const assert = require('assert');
const H = require('./harness.js');
const HOOKS = require('path').resolve(__dirname, '../pb_hooks');
require(HOOKS + '/appversion.pb.js');
const AV = require(HOOKS + '/appversion.js');
let n = 0; const ok = (m) => { n++; console.log('  ok  ' + m); };
H.store.app_release = [];
const VIEW = 'GET /ib/app/version';

// --- pembanding versi
assert.deepStrictEqual(AV.parse('v1.2.3-beta'), [1, 2, 3]); assert.deepStrictEqual(AV.parse('1.1'), [1, 1, 0]); assert.strictEqual(AV.parse('abc'), null); assert.strictEqual(AV.parse(''), null); ok('parse: v, 2 angka, sufiks, sampah');
assert.strictEqual(AV.cmp('1.10', '1.9'), 1); assert.strictEqual(AV.cmp('v1.1', '1.1.0'), 0); assert.strictEqual(AV.cmp('1.0', '2.0'), -1); assert.strictEqual(AV.cmp('x', '1.0'), 0); ok('cmp: 1.10 > 1.9, v1.1 = 1.1.0, tidak valid = sama');

// --- belum ada data: aplikasi tidak diganggu
let r = H.call(VIEW, { query: { v: '1.0' } });
assert.strictEqual(r.code, 200); assert.strictEqual(r.json.update, false); assert.strictEqual(r.json.force, false); assert.strictEqual(r.json.latest, ''); ok('belum ada rilis -> update=false');

// --- siapkan baris rilis
const rec = new H.Rec('app_release');
Object.assign(rec.d, { key: 'main', latest: '1.2', url: 'https://github.com/a/b/releases/download/v1.2/x.apk', notes: 'Perbaikan', published: '2026-12-01T00:00:00Z', minVersion: '' });
H.store.app_release.push(rec);
r = H.call(VIEW, { query: { v: '1.1' } });
assert.strictEqual(r.json.update, true); assert.strictEqual(r.json.force, false); assert.strictEqual(r.json.latest, '1.2'); assert.ok(r.json.url.startsWith('https://github.com/')); ok('versi lama -> update=true, tidak wajib');
assert.strictEqual(H.call(VIEW, { query: { v: '1.2' } }).json.update, false); ok('versi sama -> tidak ada update');
assert.strictEqual(H.call(VIEW, { query: { v: '1.3' } }).json.update, false); ok('versi lebih baru dari rilis -> tidak ada update');
assert.strictEqual(H.call(VIEW, { query: {} }).json.update, false); assert.strictEqual(H.call(VIEW, { query: { v: 'ngawur' } }).json.update, false); ok('tanpa / salah parameter v -> tidak ada update');

// --- update wajib
rec.d.minVersion = '1.1';
assert.strictEqual(H.call(VIEW, { query: { v: '1.0' } }).json.force, true); assert.strictEqual(H.call(VIEW, { query: { v: '1.0' } }).json.update, true); ok('di bawah minVersion -> force=true');
assert.strictEqual(H.call(VIEW, { query: { v: '1.1' } }).json.force, false); ok('sama dengan minVersion -> tidak wajib');
rec.d.latest = ''; rec.d.minVersion = '2.0';
assert.strictEqual(H.call(VIEW, { query: { v: '1.5' } }).json.force, true); ok('minVersion berlaku walau rilis GitHub belum terbaca');
rec.d.minVersion = ''; rec.d.latest = '1.2';

// --- refresh dari GitHub (tiruan $http)
const calls = []; let reply = null;
globalThis.$http = { send: (o) => { calls.push(o.url); if (reply instanceof Error) throw reply; return reply; } };
assert.strictEqual(AV.refresh(H.store && globalThis.$app).ok, false); ok('INDRAA_GITHUB_REPO kosong -> tidak memanggil GitHub'); assert.strictEqual(calls.length, 0);
globalThis.$os.getenv = (k) => (k === 'INDRAA_GITHUB_REPO' ? 'indraastore13/Indraastore' : '');
const rel = (o) => ({ statusCode: 200, json: Object.assign({ tag_name: 'v1.3', draft: false, prerelease: false, body: 'Fitur baru\r\n', published_at: '2026-12-13T10:00:00Z', assets: [{ name: 'indraa-store.apk', size: 6113202, digest: 'sha256:' + 'AB'.repeat(32), browser_download_url: 'https://github.com/indraastore13/Indraastore/releases/download/v1.3/indraa-store.apk' }] }, o || {}) });
reply = rel();
let x = AV.refresh(globalThis.$app);
assert.strictEqual(x.ok, true); assert.strictEqual(rec.d.latest, '1.3'); assert.strictEqual(rec.d.notes, 'Fitur baru'); assert.ok(rec.d.url.endsWith('indraa-store.apk')); assert.strictEqual(H.store.app_release.length, 1); assert.ok(calls[0].includes('/repos/indraastore13/Indraastore/releases/latest')); ok('rilis valid disimpan (tag v1.3 -> 1.3, catatan dibersihkan)');
assert.strictEqual(rec.d.size, 6113202); assert.strictEqual(rec.d.sha256, 'ab'.repeat(32)); const pub = H.call(VIEW, { query: {} }).json; assert.strictEqual(pub.size, 6113202); assert.strictEqual(pub.sha256, 'ab'.repeat(32)); assert.strictEqual(pub.latest, '1.3'); ok('ukuran dan SHA-256 dari GitHub tersimpan dan tampil di /ib/app/version (tanpa parameter v)');
reply = rel({ assets: [{ name: 'a.apk', size: -5, digest: 'md5:zzz', browser_download_url: 'https://github.com/a/b/releases/download/v1/a.apk' }] }); AV.refresh(globalThis.$app); assert.strictEqual(rec.d.size, 0); assert.strictEqual(rec.d.sha256, ''); ok('ukuran negatif dan digest tidak valid dikosongkan');
reply = rel();AV.refresh(globalThis.$app);
reply = rel({ assets: [{ name: 'x.apk', browser_download_url: 'https://evil.example/x.apk' }] });
AV.refresh(globalThis.$app); assert.strictEqual(rec.d.url, ''); ok('alamat unduhan bukan GitHub ditolak (url dikosongkan)');
reply = rel({ assets: [{ name: 'notes.txt', browser_download_url: 'https://github.com/a/b/releases/download/v1/notes.txt' }] });
AV.refresh(globalThis.$app); assert.strictEqual(rec.d.url, ''); ok('lampiran bukan .apk diabaikan');
const before = rec.d.latest;
reply = rel({ tag_name: 'rilis-baru' }); assert.strictEqual(AV.refresh(globalThis.$app).ok, false); assert.strictEqual(rec.d.latest, before); ok('tag tidak dikenali -> data lama tetap');
reply = rel({ prerelease: true }); assert.strictEqual(AV.refresh(globalThis.$app).ok, false); ok('prerelease diabaikan');
reply = { statusCode: 404, json: {} }; assert.strictEqual(AV.refresh(globalThis.$app).ok, false); assert.strictEqual(rec.d.latest, before); ok('404 (belum ada rilis / repo privat) -> data lama tetap');
reply = new Error('timeout'); assert.strictEqual(AV.refresh(globalThis.$app).ok, false); assert.strictEqual(rec.d.latest, before); ok('GitHub tidak terjangkau -> data lama tetap, tidak melempar galat');
globalThis.$os.getenv = (k) => (k === 'INDRAA_GITHUB_REPO' ? 'bukan repo; rm -rf' : '');
calls.length = 0; assert.strictEqual(AV.refresh(globalThis.$app).ok, false); assert.strictEqual(calls.length, 0); ok('nilai repo tidak valid tidak pernah dikirim ke GitHub');

assert.ok(H.crons.indraaAppRelease, 'cron terdaftar'); ok('cron indraaAppRelease terdaftar');
console.log(n + ' tes lolos');
