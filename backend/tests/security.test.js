// Tes logika pengamanan: validasi URL gambar, nama terlarang, pembatas laju, dan perilaku CAPTCHA.
const assert = require('assert');
const H = require('./harness.js');
const HOOKS = require('path').resolve(__dirname, '../pb_hooks');
const L = require(HOOKS + '/lib.js');
const RL = require(HOOKS + '/ratelimit.js');
const C = require(HOOKS + '/captcha.js');
let n = 0; const ok = (m) => { n++; console.log('  ok  ' + m); };
const env = (o) => { globalThis.$os = { getenv: (k) => (o[k] === undefined ? '' : o[k]) }; };

// ---------- URL gambar: hanya unggahan toko sendiri ----------
env({});
const good = '/api/files/uploads/abc123def456ghi/foto_abc123.jpg';
assert.strictEqual(L.isOwnUpload(good), true); ok('path unggahan sendiri diterima');
const bad = [
  'https://situs-lain.com/x?/api/files/uploads/abc123def456ghi/foto.jpg',   // celah lama: potongan teks di mana saja
  '//situs-lain.com/api/files/uploads/abc123def456ghi/foto.jpg',            // protocol-relative
  '/api/files/uploads/abc123def456ghi/foto.jpg?x=https://situs-lain.com',   // query
  '/api/files/uploads/abc123def456ghi/../../x.png',                         // path traversal
  '/api/files/uploads/abc/foto.jpg',                                        // id terlalu pendek
  'javascript:alert(1)//api/files/uploads/abc123def456ghi/f.jpg',
  'http://api.indraastore.my.id/api/files/uploads/abc123def456ghi/f.jpg',   // bukan https
  'https://api.indraastore.my.id/api/files/uploads/abc123def456ghi/f.jpg',  // absolut tapi PUBLIC_URL belum diisi
  '', null, undefined,
];
bad.forEach((u) => assert.strictEqual(L.isOwnUpload(u), false, 'harus ditolak: ' + u)); ok(bad.length + ' bentuk URL berbahaya ditolak (termasuk celah lama)');
env({ PUBLIC_URL: 'https://api.indraastore.my.id/' });
assert.strictEqual(L.isOwnUpload('https://api.indraastore.my.id/api/files/uploads/abc123def456ghi/f.jpg'), true); ok('alamat absolut diterima hanya bila sama dengan PUBLIC_URL');
assert.strictEqual(L.isOwnUpload('https://api.indraastore.my.id.penyerang.com/api/files/uploads/abc123def456ghi/f.jpg'), false);
assert.strictEqual(L.isOwnUpload('https://penyerang.com/api/files/uploads/abc123def456ghi/f.jpg'), false); ok('domain mirip atau domain lain ditolak walau PUBLIC_URL diisi');
assert.strictEqual(L.userFoto('https://situs-lain.com/x?/api/files/uploads/'), null); assert.strictEqual(L.userFoto(good), good); assert.strictEqual(L.userFoto(''), ''); ok('userFoto: celah lama tertutup, foto sah dan kosong tetap lolos');
assert.strictEqual(L.userFotos(good + ', ' + good.replace('foto_abc123', 'foto2')) !== null, true);
assert.strictEqual(L.userFotos(good + ', https://situs-lain.com/x?/api/files/uploads/'), null); ok('userFotos: satu URL luar menggagalkan seluruh daftar');

// ---------- nama terlarang ----------
['Admin', 'admin123', 'Indraa Store', 'OFFICIAL_toko', 'staff-01', 'Moderator'].forEach((x) => assert.strictEqual(L.reservedName(x), true, x));
['budi', 'Radit_99', 'Gamer Pro', 'Sultan'].forEach((x) => assert.strictEqual(L.reservedName(x), false, x)); ok('nama penyamar pengelola diblokir, nama biasa lolos');

// ---------- pembatas laju ----------
const key = 'promo:u1';
for (let i = 1; i <= 3; i++) assert.strictEqual(RL.hit($app, key, 3, 60000), true);
assert.strictEqual(RL.hit($app, key, 3, 60000), false); assert.strictEqual(RL.hit($app, key, 3, 60000), false); ok('3 percobaan lolos, ke-4 dan seterusnya ditolak');
assert.strictEqual(RL.hit($app, 'promo:u2', 3, 60000), true); ok('kunci pengguna lain tidak ikut terkunci');
assert.strictEqual(H.store.rate_limits.length, 2); ok('satu baris per kunci (tidak menumpuk)');
H.store.rate_limits.find((r) => r.getString('key') === key).set('windowStart', Date.now() - 61000);
assert.strictEqual(RL.hit($app, key, 3, 60000), true); ok('jendela waktu lewat: penghitung mulai dari awal');
const realApp = globalThis.$app;
globalThis.$app = Object.assign({}, realApp, { runInTransaction: () => { throw new Error('db mati'); } });
assert.strictEqual(RL.hit($app, 'x:1', 1, 1000), true); ok('database gagal: pembatas gagal-terbuka (toko tidak terkunci)');
globalThis.$app = realApp;

// ---------- CAPTCHA ----------
env({});
assert.deepStrictEqual(C.check('apa-saja'), { ok: true }); ok('secret kosong: CAPTCHA mati, semua lolos (perilaku yang diwajibkan docs)');
env({ INDRAA_TURNSTILE_SECRET: 'rahasia' });
const send = (res) => { globalThis.$http = { send: () => { if (res instanceof Error) throw res; return res; } }; };
send({ statusCode: 200, json: { success: true } }); assert.strictEqual(C.check('tok').ok, true); ok('token valid: lolos');
send({ statusCode: 200, json: { success: false, 'error-codes': ['invalid-input-response'] } }); assert.strictEqual(C.check('tok').ok, false); ok('token tidak valid: ditolak');
assert.strictEqual(C.check('').ok, false); assert.strictEqual(C.check('x'.repeat(3000)).ok, false); ok('token kosong atau terlalu panjang: ditolak tanpa menghubungi Cloudflare');
send({ statusCode: 503, json: {} }); assert.strictEqual(C.check('tok').ok, true); ok('Cloudflare 5xx: dilewatkan (gangguan sisi Cloudflare)');
send(new Error('timeout')); assert.strictEqual(C.check('tok').ok, true); ok('Cloudflare tidak terjangkau: dilewatkan');
send({ statusCode: 400, json: {} }); assert.strictEqual(C.check('tok').ok, false); send({ statusCode: 403, json: {} }); assert.strictEqual(C.check('tok').ok, false); ok('balasan 4xx: DITOLAK (celah gagal-terbuka lama tertutup)');
console.log('\n' + n + ' pemeriksaan keamanan lolos');
