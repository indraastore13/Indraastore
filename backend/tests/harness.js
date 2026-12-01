// Harness JSVM tiruan: menjalankan handler pb_hooks di Node dengan $app/Record palsu untuk menguji LOGIKA
// (izin, pemblokiran, pencatatan). Ini BUKAN pengganti PocketBase sungguhan: SQL, transaksi, dan API asli tidak diuji di sini.
// Jalankan semua:  node backend/tests/run.js
const path = require('path');
const HOOKS = path.resolve(__dirname, '../pb_hooks');
globalThis.__hooks = HOOKS;
const routes = {}; const crons = {};
globalThis.routerAdd = (m, p, h) => { routes[m + ' ' + p] = h; };
globalThis.cronAdd = (n, s, h) => { crons[n] = h; };
globalThis.onRecordAfterUpdateSuccess = () => {}; globalThis.onRecordRequestPasswordResetRequest = () => {}; globalThis.onRecordRequestVerificationRequest = () => {};
globalThis.toString = (x) => String(x);
let seq = 0;
class Rec {
  constructor(col) { this._col = typeof col === 'string' ? col : col.name; this.id = 'r' + (++seq); this.d = {}; this.tokenKeyRefreshed = 0; this.d.created = new Date(Date.now() + seq).toISOString().replace('T', ' '); }
  set(k, v) { this.d[k] = v; } get(k) { return this.d[k]; }
  getString(k) { const v = this.d[k]; return v === undefined || v === null ? '' : String(v); }
  getBool(k) { return !!this.d[k]; } getInt(k) { return Number(this.d[k] || 0); }
  getDateTime(k) { return { string: () => this.d[k] }; }
  email() { return this.d.email || ''; } verified() { return !!this.d.verified; } setVerified(v) { this.d.verified = v; }
  collection() { return { name: this._col }; } refreshTokenKey() { this.tokenKeyRefreshed++; }
  validatePassword(p) { return this.d.password === p; } setPassword(p) { this.d.password = p; } newAuthToken() { return 'tok-' + this.id; }
}
globalThis.Record = Rec;
const store = { users: [], admin_logs: [], orders: [], rate_limits: [] };
const tokens = {};
globalThis.$os = { getenv: () => '' };
globalThis.$app = {
  findCollectionByNameOrId: (n) => ({ name: n }),
  save: (r) => { if (!store[r._col].includes(r)) store[r._col].push(r); },
  findRecordById: (c, id) => { const r = store[c].find((x) => x.id === id); if (!r) throw new Error('nf'); return r; },
  findAuthRecordByToken: (t) => { if (!tokens[t]) throw new Error('bad token'); return tokens[t]; },
  findAuthRecordByEmail: (c, em) => { const r = store[c].find((x) => x.d.email === em); if (!r) throw new Error('nf'); return r; },
  findRecordsByFilter: (c, filter, sort, limit, offset, params) => {
    let rows = store[c].slice();
    if (params && params.t !== undefined && filter.includes('action ~')) rows = rows.filter((r) => r.getString('action').includes(params.t));
    if (sort === '-created') rows.sort((a, b) => (a.d.created < b.d.created ? 1 : -1));
    return rows.slice(offset, offset + limit);
  },
  findFirstRecordByFilter: (c, f, p) => {
    const r = (store[c] || []).find((x) => p && p.k !== undefined && x.getString('key') === p.k);
    if (!r) throw new Error('nf');
    return r;
  },
  runInTransaction: (fn) => fn(globalThis.$app),
  countRecords: () => 0,
  logger: () => ({ warn() {}, error() {}, info() {} }),
  db: () => ({ newQuery: () => ({ bind() { return this; }, execute() {}, one() {} }) }),
};
function mkUser(role, extra) { const u = new Rec('users'); Object.assign(u.d, { role, verified: true, username: role + u.id, email: u.id + '@x.co' }, extra || {}); store.users.push(u); const t = 'T-' + u.id; tokens[t] = u; return { u, t }; }
function call(route, { token, body, params, query } = {}) {
  const h = routes[route]; if (!h) throw new Error('route tidak ada: ' + route);
  const out = { code: 0, json: null };
  const e = {
    request: { body: JSON.stringify(body || {}), header: { get: (k) => (k === 'Authorization' && token ? 'Bearer ' + token : '') }, url: { query: () => ({ get: (k) => (query && query[k] !== undefined ? String(query[k]) : '') }) }, pathValue: (k) => (params || {})[k] },
    response: { header: () => ({ set() {} }) },
    json: (c, o) => { out.code = c; out.json = o; return o; },
  };
  h(e); return out;
}
module.exports = { routes, crons, store, tokens, mkUser, call, Rec };
