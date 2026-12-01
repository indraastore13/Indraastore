// Tes jalur handler untuk perbaikan keamanan: nama terlarang (daftar, profil) dan batas percobaan ganti password.
const assert = require('assert');
const H = require('./harness.js');
const P = require('path').resolve(__dirname, '../pb_hooks') + '/';
for (const f of ['mailer.js', 'push.js']) require.cache[P + f] = { id: P + f, filename: P + f, loaded: true, exports: new Proxy({}, { get: () => () => {} }) };
require(P + 'indraa.pb.js'); require(P + 'profile_offers.pb.js');
let n = 0; const ok = (m) => { n++; console.log('  ok  ' + m); };
const fix = (o) => (typeof o === 'string' ? o : o);

// daftar dengan username penyamar
let r = H.call('POST /ib/auth/register', { body: { username: 'Admin Indraa', email: 'a@b.co', password: 'password123', ingame: 'gamer1' } });
assert.strictEqual(r.code, 400); assert.ok(/tidak tersedia/.test(r.json.error)); assert.strictEqual(H.store.users.length, 0); ok('daftar dengan username "Admin Indraa": 400, tidak ada akun dibuat');

// profil: pengguna biasa tidak boleh berganti ke nama penyamar; admin boleh; nama yang sama tidak diperiksa ulang
const buyer = H.mkUser('user', { username: 'budi', password: 'rahasia123' });
const old = H.mkUser('user', { username: 'AdminFans', password: 'rahasia123' });
const adm = H.mkUser('admin', { username: 'Admin' });
r = H.call('PATCH /ib/auth/profile', { token: buyer.t, body: { username: 'Admin Toko', ingame: 'gamer1' } });
assert.strictEqual(r.code, 400); ok('pengguna biasa ganti username jadi "Admin Toko": ditolak');
r = H.call('PATCH /ib/auth/profile', { token: old.t, body: { username: 'AdminFans', ingame: 'gamer1' } });
assert.strictEqual(r.code, 200, JSON.stringify(r.json)); ok('akun lama bernama "AdminFans" tetap bisa mengubah in-game (username tidak berubah)');
r = H.call('PATCH /ib/auth/profile', { token: adm.t, body: { username: 'Admin', ingame: 'gamer1' } });
assert.strictEqual(r.code, 200, JSON.stringify(r.json)); ok('admin boleh memakai nama berkata "Admin"');

// ganti password: batas 10 percobaan per 15 menit
const CP = 'POST /ib/auth/change-password';
for (let i = 1; i <= 10; i++) { r = H.call(CP, { token: buyer.t, body: { oldPassword: 'salah' + i, newPassword: 'passwordbaru1' } }); assert.strictEqual(r.code, 400); }
ok('10 tebakan password lama pertama dijawab 400 "Password lama salah"');
r = H.call(CP, { token: buyer.t, body: { oldPassword: 'rahasia123', newPassword: 'passwordbaru1' } });
assert.strictEqual(r.code, 429); ok('percobaan ke-11 ditolak 429, bahkan dengan password lama yang BENAR (tebakan tidak bisa dilanjutkan)');
r = H.call(CP, { token: old.t, body: { oldPassword: 'rahasia123', newPassword: 'passwordbaru1' } });
assert.strictEqual(r.code, 200, JSON.stringify(r.json)); ok('pengguna lain tidak terpengaruh batas itu');
console.log('\n' + n + ' pemeriksaan jalur handler keamanan lolos');
