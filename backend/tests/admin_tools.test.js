const assert = require('assert');
const H = require('./harness.js');
const HOOKS = require('path').resolve(__dirname, '../pb_hooks');
require(HOOKS + '/admin_tools.pb.js');
require(HOOKS + '/indraa.pb.js');
const A = require(HOOKS + '/audit.js');
const L = require(HOOKS + '/lib.js');
let n = 0; const ok = (m) => { n++; console.log('  ok  ' + m); };

const admin = H.mkUser('admin'), admin2 = H.mkUser('admin'), buyer = H.mkUser('user'), other = H.mkUser('user');
const BLOCK = 'PATCH /ib/users/{uid}/block';

// --- izin
assert.strictEqual(H.call(BLOCK, { params: { uid: buyer.u.id }, body: { blocked: true } }).code, 401); ok('tanpa login -> 401');
assert.strictEqual(H.call(BLOCK, { token: other.t, params: { uid: buyer.u.id }, body: { blocked: true } }).code, 403); ok('pengguna biasa -> 403');
assert.strictEqual(H.call(BLOCK, { token: admin.t, params: { uid: admin.u.id }, body: { blocked: true } }).code, 400); ok('admin tidak bisa memblokir diri sendiri');
assert.strictEqual(H.call(BLOCK, { token: admin.t, params: { uid: admin2.u.id }, body: { blocked: true } }).code, 400); ok('admin tidak bisa memblokir admin lain');
assert.strictEqual(H.call(BLOCK, { token: admin.t, params: { uid: 'nope' }, body: { blocked: true } }).code, 404); ok('pengguna tidak ada -> 404');
assert.strictEqual(H.call(BLOCK, { token: admin.t, params: { uid: buyer.u.id }, body: {} }).code, 400); ok('body tanpa blocked -> 400');
assert.strictEqual(H.store.admin_logs.length, 0); ok('penolakan tidak mencatat apa pun');

// --- blokir
assert.ok(L.currentUser({ request: { header: { get: () => 'Bearer ' + buyer.t } } }), 'sebelum diblokir sesi valid');
let r = H.call(BLOCK, { token: admin.t, params: { uid: buyer.u.id }, body: { blocked: true, note: '  spam   pesanan ' } });
assert.strictEqual(r.code, 200); assert.strictEqual(r.json.blocked, true); assert.strictEqual(r.json.blockedNote, 'spam   pesanan'); ok('blokir berhasil, catatan ikut tersimpan');
assert.strictEqual(buyer.u.tokenKeyRefreshed, 1); ok('token lama dicabut (refreshTokenKey)');
assert.strictEqual(L.currentUser({ request: { header: { get: () => 'Bearer ' + buyer.t } } }), null); ok('pengguna diblokir: currentUser = null (sesi langsung mati)');
assert.strictEqual(H.call('GET /ib/users', { token: buyer.t }).code, 401); ok('rute admin/pengguna menolak token pengguna diblokir');
assert.strictEqual(H.store.admin_logs.length, 1);
let lg = H.store.admin_logs[0]; assert.strictEqual(lg.getString('action'), 'user.block'); assert.strictEqual(lg.getString('target'), buyer.u.getString('username')); assert.strictEqual(lg.getString('admin'), admin.u.getString('username')); assert.ok(lg.getString('summary').startsWith('alasan: spam pesanan')); ok('aksi tercatat (siapa, apa, sasaran, alasan; spasi dirapikan)');
H.call(BLOCK, { token: admin.t, params: { uid: buyer.u.id }, body: { blocked: true, note: 'lagi' } });
assert.strictEqual(buyer.u.tokenKeyRefreshed, 1); assert.strictEqual(H.store.admin_logs.length, 1); ok('blokir ulang tidak mencatat ganda dan tidak mencabut token lagi');
// userOut tidak membocorkan catatan bila tidak diblokir
r = H.call(BLOCK, { token: admin.t, params: { uid: buyer.u.id }, body: { blocked: false } });
assert.strictEqual(r.json.blocked, false); assert.strictEqual(r.json.blockedNote, ''); assert.strictEqual(H.store.admin_logs.length, 2); assert.strictEqual(H.store.admin_logs[1].getString('action'), 'user.unblock'); ok('buka blokir: catatan dihapus, tercatat user.unblock');

// --- daftar catatan
for (let i = 0; i < 60; i++) A.log($app, admin.u, i % 2 ? 'order.status' : 'service.update', 'T' + i, 'x'.repeat(500));
assert.strictEqual(H.store.admin_logs[5].getString('summary').length, 300); ok('ringkasan dipotong 300 karakter');
let p1 = H.call('GET /ib/admin/logs', { token: admin.t });
assert.strictEqual(p1.code, 200); assert.strictEqual(p1.json.logs.length, 50); assert.strictEqual(p1.json.hasMore, true); assert.strictEqual(p1.json.page, 1); ok('halaman 1: 50 baris, hasMore = true');
let p2 = H.call('GET /ib/admin/logs', { token: admin.t, query: { page: 2 } });
assert.strictEqual(p2.json.logs.length, 12); assert.strictEqual(p2.json.hasMore, false); ok('halaman 2: 12 baris sisa, hasMore = false (total 62)');
assert.ok(p1.json.logs[0].createdAtMs >= p1.json.logs[1].createdAtMs); ok('urutan terbaru dulu');
let f = H.call('GET /ib/admin/logs', { token: admin.t, query: { type: 'order', perPage: 500 } });
assert.ok(f.json.logs.length > 0 && f.json.logs.every((x) => x.action.startsWith('order.'))); assert.strictEqual(f.json.perPage, 100); ok('filter jenis "order" + perPage dibatasi 100');
assert.strictEqual(H.call('GET /ib/admin/logs', { token: other.t }).code, 403); assert.strictEqual(H.call('GET /ib/admin/logs').code, 401); ok('daftar catatan: pengguna biasa 403, tamu 401');
const out = H.call('GET /ib/admin/logs', { token: admin.t, query: { type: 'zz"; DROP' } }); assert.strictEqual(out.code, 200); ok('parameter type aneh dibersihkan, tidak error');

// --- audit tidak boleh menggagalkan aksi
const broken = { findCollectionByNameOrId: () => { throw new Error('db mati'); }, logger: () => ({ warn() {} }) };
A.log(broken, admin.u, 'x.y', 't', 's'); ok('audit.log tidak melempar galat walau database gagal');
A.log($app, null, 'x.y', 't', 's'); ok('audit.log aman tanpa objek admin');
assert.ok(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(A.cutoff())); ok('format batas pembersihan sama dengan kolom created PocketBase');
assert.doesNotThrow(() => H.crons['indraaAuditCleanup']()); ok('cron pembersihan berjalan');
console.log('\n' + n + ' pemeriksaan harness lolos');
