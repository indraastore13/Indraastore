/// <reference path="../pb_data/types.d.ts" />
// Pendaftaran token perangkat untuk push (FCM). Dipanggil aplikasi Android setelah login / saat keluar akun.
// Handler berjalan di runtime terpisah, jadi helper dimuat lewat require() DI DALAM handler.

// Catatan: handler berjalan di runtime terpisah, jadi konstanta TIDAK boleh ada di luar handler.

routerAdd("POST", "/ib/push/register", (e) => {
  const L = require(`${__hooks}/lib.js`);
  L.noStore(e);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  const MAX_DEVICES_PER_USER = 10;
  const token = L.str(L.body(e).token, 4096);
  if (token.length < 20 || token.length > 1000 || !/^[A-Za-z0-9:_.\-]+$/.test(token)) return L.err(e, 400, "Token tidak valid.");
  if (!require(`${__hooks}/ratelimit.js`).hit($app, "push:" + u.id, 20, 60 * 60 * 1000)) return L.err(e, 429, "Terlalu sering. Coba lagi nanti.");
  try {
    let rec = null;
    try { rec = $app.findFirstRecordByData("devices", "token", token); } catch (_) { rec = null; }
    if (!rec) {
      rec = new Record($app.findCollectionByNameOrId("devices"));
      rec.set("token", token);
    }
    // Token milik satu HP: bila HP dipakai akun lain, token berpindah ke akun yang login sekarang.
    rec.set("uid", u.id);
    rec.set("platform", "android");
    rec.set("seen", Date.now());
    $app.save(rec);
    // batasi jumlah perangkat per akun (yang paling lama tidak aktif dibuang)
    $app.findRecordsByFilter("devices", "uid = {:u}", "-seen", 50, MAX_DEVICES_PER_USER, { u: u.id })
      .forEach((r) => { try { $app.delete(r); } catch (_) { /* abaikan */ } });
  } catch (x) {
    $app.logger().error("daftar token push gagal", "error", String(x));
    return L.err(e, 500, "Gagal mendaftarkan perangkat.");
  }
  return e.json(200, { ok: true });
});

routerAdd("POST", "/ib/push/unregister", (e) => {
  const L = require(`${__hooks}/lib.js`);
  L.noStore(e);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  const token = L.str(L.body(e).token, 4096);
  try {
    const rec = $app.findFirstRecordByData("devices", "token", token);
    if (rec.getString("uid") === u.id) $app.delete(rec); // hanya pemilik token yang boleh mencabutnya
  } catch (_) { /* token tidak ada: anggap sudah beres */ }
  return e.json(200, { ok: true });
});
