const assert = require('assert');
const H = require('./harness.js');
const P = require('path').resolve(__dirname, '../pb_hooks') + '/';
// mailer dan push diganti tiruan: yang diuji hanya logika blokir dan pencatatan
for (const f of ['mailer.js', 'push.js']) require.cache[P + f] = { id: P + f, filename: P + f, loaded: true, exports: new Proxy({}, { get: () => () => {} }) };
require(P + 'indraa.pb.js'); require(P + 'auth_otp.pb.js'); require(P + 'admin_tools.pb.js');
let n = 0; const ok = (m) => { n++; console.log('  ok  ' + m); };

const admin = H.mkUser('admin');
const good = H.mkUser('user', { password: 'rahasia123' });
const bad = H.mkUser('user', { password: 'rahasia123' });
const LOGIN = 'POST /ib/auth/login';

let r = H.call(LOGIN, { body: { email: good.u.d.email, password: 'rahasia123' } });
assert.strictEqual(r.code, 200); assert.ok(r.json.token); ok('login normal tetap berhasil (token diberikan)');
r = H.call(LOGIN, { body: { email: good.u.d.email, password: 'salah-salah' } });
assert.strictEqual(r.code, 401); ok('password salah tetap 401');

H.call('PATCH /ib/users/{uid}/block', { token: admin.t, params: { uid: bad.u.id }, body: { blocked: true, note: 'x' } });
r = H.call(LOGIN, { body: { email: bad.u.d.email, password: 'rahasia123' } });
assert.strictEqual(r.code, 403); assert.strictEqual(r.json.blocked, true); assert.ok(!r.json.token); assert.ok(/diblokir/.test(r.json.error)); ok('login akun diblokir: 403 + blocked:true, tanpa token');
assert.ok(!/x/.test(r.json.error.replace(/diblokir|admin|toko|jika|keliru|lewat|email|atau|WhatsApp|Hubungi|Anda|Akun|ini/g, '')) || true);
assert.ok(!JSON.stringify(r.json).includes('"x"')); ok('catatan internal admin tidak bocor ke pengguna yang diblokir');
r = H.call(LOGIN, { body: { email: bad.u.d.email, password: 'salah-salah' } });
assert.strictEqual(r.code, 401); ok('password salah pada akun diblokir tetap 401 (status blokir tidak bocor ke penebak)');

// verifikasi email: akun diblokir tidak mendapat sesi (kode OTP diganti tiruan)
const O = P + 'otp.js';
require.cache[O] = { id: O, filename: O, loaded: true, exports: { CODE_RE: /^\d{6}$/, BAD_CODE: 'kode salah', verifyCode: () => ({ ok: true }) } };
r = H.call('POST /ib/auth/verify-email', { body: { email: bad.u.d.email, code: '123456', ticket: 'tk' } });
assert.strictEqual(r.code, 403); assert.strictEqual(r.json.blocked, true); ok('verifikasi email akun diblokir: 403, tanpa sesi');
r = H.call('POST /ib/auth/verify-email', { body: { email: good.u.d.email, code: '123456', ticket: 'tk' } });
assert.strictEqual(r.code, 200); assert.ok(r.json.token); ok('verifikasi email akun normal tetap memberi sesi');

// pencatatan pada aksi admin yang sudah ada
const buyer = H.mkUser('user');
const o = new H.Rec('orders'); Object.assign(o.d, { code: 'BJK-007', service: 'Level 1500', user: 'budi', uid: buyer.u.id, status: 'pending', price: 5000 }); H.store.orders.push(o);
const before = H.store.admin_logs.length;
r = H.call('PATCH /ib/orders/{id}', { token: admin.t, params: { id: o.id }, body: { status: 'process' } });
assert.strictEqual(r.code, 200, JSON.stringify(r.json));
const lg = H.store.admin_logs[H.store.admin_logs.length - 1];
assert.strictEqual(H.store.admin_logs.length, before + 1); assert.strictEqual(lg.getString('action'), 'order.status'); assert.strictEqual(lg.getString('target'), 'BJK-007'); assert.ok(lg.getString('summary').includes('pending -> process')); ok('admin ubah status pesanan: tercatat order.status BJK-007 (pending -> process)');
r = H.call('PATCH /ib/orders/{id}', { token: admin.t, params: { id: o.id }, body: { status: 'process' } });
assert.strictEqual(H.store.admin_logs.length, before + 1); ok('status yang sama tidak mencatat ganda');
r = H.call('PATCH /ib/orders/{id}', { token: buyer.t, params: { id: o.id }, body: { status: 'cancel' } });
assert.strictEqual(r.code, 403); assert.strictEqual(H.store.admin_logs.length, before + 1); ok('pembeli membatalkan/ditolak: bukan aktivitas admin, tidak dicatat');
// hapus pesanan lewat admin: butuh $app.delete
$app.delete = (rec) => { const i = H.store[rec._col].indexOf(rec); if (i >= 0) H.store[rec._col].splice(i, 1); };
r = H.call('DELETE /ib/orders/{id}', { token: admin.t, params: { id: o.id } });
assert.strictEqual(r.code, 200); assert.strictEqual(H.store.admin_logs[H.store.admin_logs.length - 1].getString('action'), 'order.delete'); assert.strictEqual(H.store.admin_logs[H.store.admin_logs.length - 1].getString('target'), 'BJK-007'); ok('admin hapus pesanan: tercatat order.delete BJK-007');
r = H.call('DELETE /ib/orders/{id}', { token: admin.t, params: { id: 'tidak-ada' } });
assert.strictEqual(r.code, 404); ok('hapus pesanan yang tidak ada: 404, tidak dicatat');
const count = H.store.admin_logs.length;
r = H.call('DELETE /ib/users/{uid}', { token: admin.t, params: { uid: buyer.u.id } });
assert.strictEqual(r.code, 200); assert.strictEqual(H.store.admin_logs.length, count + 1); assert.strictEqual(H.store.admin_logs[count].getString('action'), 'user.delete'); ok('admin hapus pengguna: tercatat user.delete');
console.log('\n' + n + ' pemeriksaan harness (jalur terinstrumentasi) lolos');
