/*
 * TimeLy FCM sender — service kecil (tanpa dependensi, Node 18+) yang dipanggil oleh hook PocketBase.
 * Alasan ada: untuk memanggil FCM HTTP v1 perlu token OAuth yang ditandatangani RS256, dan hook JSVM
 * PocketBase tidak punya RS256. Service ini menandatanganinya dengan service account Firebase.
 *
 *   POST /send    header x-sender-secret: <SENDER_SECRET>
 *                 body { tokens:[...], title, body, data:{...} }
 *                 -> { results:[{ token, ok, error?, dead?, message? }] }   (dead = token mati, hapus dari database)
 *   GET  /health  -> { ok:true, project }
 */
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';

const PORT = Number(process.env.PORT || 8787);
const SECRET = process.env.SENDER_SECRET || '';
const KEY_FILE = process.env.FCM_KEY_FILE || '/run/secrets/fcm-key.json';
const TOKEN_URL = process.env.FCM_TOKEN_URL || 'https://oauth2.googleapis.com/token';
const API_BASE = (process.env.FCM_API_BASE || 'https://fcm.googleapis.com').replace(/\/+$/, '');
const CHANNEL_ID = process.env.FCM_CHANNEL_ID || 'timely_default';
const ICON = process.env.FCM_ICON || 'ic_stat_timely';
const BATCH = 25;

if (SECRET.length < 32) { console.error('SENDER_SECRET wajib diisi dan minimal 32 karakter (openssl rand -hex 24).'); process.exit(1); }
const sa = JSON.parse(fs.readFileSync(KEY_FILE, 'utf8'));
if (!sa.client_email || !sa.private_key || !sa.project_id) { console.error('File service account tidak lengkap.'); process.exit(1); }

const b64u = (x) => Buffer.from(x).toString('base64url');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let cached = { token: null, exp: 0 };

async function accessToken() {
  const now = Math.floor(Date.now() / 1000);
  if (cached.token && cached.exp - 60 > now) return cached.token;
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64u(JSON.stringify({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: TOKEN_URL, iat: now, exp: now + 3600,
  }));
  const sig = crypto.createSign('RSA-SHA256').update(head + '.' + claim).sign(sa.private_key).toString('base64url');
  const res = await fetch(TOKEN_URL, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: head + '.' + claim + '.' + sig }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.access_token) throw new Error('Gagal ambil access token Google: ' + res.status + ' ' + JSON.stringify(j).slice(0, 200));
  cached = { token: j.access_token, exp: now + (j.expires_in || 3600) };
  return cached.token;
}

async function sendOne(tok, msg, at, attempt = 1) {
  let res;
  try {
    res = await fetch(`${API_BASE}/v1/projects/${sa.project_id}/messages:send`, {
      method: 'POST', headers: { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: {
        token: tok,
        notification: { title: msg.title, body: msg.body },
        data: msg.data,
        android: { priority: 'HIGH', ttl: '86400s', notification: { channel_id: CHANNEL_ID, icon: ICON } },
      } }),
    });
  } catch (e) {
    if (attempt < 2) { await sleep(1000); return sendOne(tok, msg, at, attempt + 1); }
    return { token: tok, ok: false, error: 'NETWORK', message: String(e && e.message).slice(0, 160) };
  }
  if (res.ok) return { token: tok, ok: true };
  if ((res.status >= 500 || res.status === 429) && attempt < 2) { await sleep(1000); return sendOne(tok, msg, at, attempt + 1); }
  const j = await res.json().catch(() => ({}));
  const err = j.error || {};
  const detail = (err.details || []).find((d) => d && d.errorCode);
  const code = (detail && detail.errorCode) || err.status || String(res.status);
  const dead = code === 'UNREGISTERED' || res.status === 404 ||
    (code === 'INVALID_ARGUMENT' && /registration token/i.test(err.message || ''));
  return { token: tok, ok: false, error: code, dead, message: String(err.message || '').slice(0, 160) };
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > 2_000_000) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
const reply = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };

http.createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && req.url === '/health') return reply(res, 200, { ok: true, project: sa.project_id });
    if (req.method !== 'POST' || req.url !== '/send') return reply(res, 404, { error: 'not found' });
    if (!safeEqual(req.headers['x-sender-secret'] || '', SECRET)) return reply(res, 401, { error: 'secret salah' });

    if (!/^application\/json\b/i.test(String(req.headers['content-type'] || ''))) return reply(res, 415, { error: 'content-type harus application/json' });
    const b = JSON.parse(await readBody(req) || '{}');
    if (!b || typeof b !== 'object' || Array.isArray(b)) return reply(res, 400, { error: 'body tidak valid' });
    const tokens = [...new Set((Array.isArray(b.tokens) ? b.tokens : []).map(String).filter((t) => t && t.length <= 4096))].slice(0, 5000);
    if (!tokens.length) return reply(res, 200, { results: [] });
    const data = {};
    // allow-list kunci data (huruf/angka/_), maks 20 kunci, nilai dipotong — cegah payload liar ke FCM
    Object.entries((b.data && typeof b.data === 'object') ? b.data : {}).slice(0, 20).forEach(([k, v]) => {
      if (/^[A-Za-z_][A-Za-z0-9_]{0,39}$/.test(k) && !/^(google|gcm|from|message_type)/i.test(k)) data[k] = String(v).slice(0, 1000);
    });
    const msg = { title: String(b.title || 'TimeLy').slice(0, 120), body: String(b.body || '').slice(0, 600), data };

    const at = await accessToken();
    const results = [];
    for (let i = 0; i < tokens.length; i += BATCH) {
      results.push(...await Promise.all(tokens.slice(i, i + BATCH).map((t) => sendOne(t, msg, at))));
    }
    const counts = {};
    results.filter((r) => !r.ok).forEach((r) => { counts[r.error] = (counts[r.error] || 0) + 1; });
    console.log(new Date().toISOString(), 'send', tokens.length, 'ok', results.filter((r) => r.ok).length, 'gagal', JSON.stringify(counts));
    reply(res, 200, { results });
  } catch (e) {
    console.error(new Date().toISOString(), 'error', e && e.message);   // detail hanya di log server
    reply(res, 500, { error: 'internal error' });                         // jangan bocorkan pesan internal ke klien
  }
}).listen(PORT, process.env.BIND_HOST || '0.0.0.0', () => console.log('FCM sender siap di :' + PORT + ' (project ' + sa.project_id + ')'));
