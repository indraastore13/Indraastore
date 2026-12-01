/// <reference path="../pb_data/types.d.ts" />
// Route /ib untuk data akses akun joki + pembersihan otomatis. Logika ada di pb_hooks/creds.js.
// Handler berjalan di runtime terpisah, jadi semua helper dimuat lewat require() DI DALAM handler.

// Pelanggan memperbarui data akses (mis. password diganti / backup code terpakai) selama pesanan masih berjalan.
routerAdd("PUT", "/ib/creds/{checkoutId}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const C = require(`${__hooks}/creds.js`);
  L.noStore(e);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!C.ready()) return L.err(e, 503, "Penyimpanan data akun belum aktif. Hubungi admin.");
  const checkoutId = e.request.pathValue("checkoutId");
  if (!require(`${__hooks}/ratelimit.js`).hit($app, "creds:" + u.id, 20, 60 * 60 * 1000)) return L.err(e, 429, "Terlalu sering memperbarui data akun. Coba lagi nanti.");

  // hanya pemilik, dan hanya selama ada pesanan menunggu/diproses di checkout itu
  const active = $app.countRecords("orders", $dbx.exp(
    "checkoutId = {:c} AND uid = {:u} AND (status = 'pending' OR status = 'process')", { c: checkoutId, u: u.id }));
  if (active < 1) return L.err(e, 404, "Pesanan tidak ditemukan atau sudah selesai.");

  const v = C.clean(L.body(e).creds);
  if (v.error) return L.err(e, 400, v.error);
  try {
    C.save($app, checkoutId, u.id, C.seal(v.data));
  } catch (x) {
    $app.logger().error("simpan data akun gagal"); // sengaja tanpa detail
    return L.err(e, 500, "Gagal menyimpan data akun.");
  }
  return e.json(200, { ok: true });
});

// Admin membuka data akses satu checkout. Setiap pembukaan dicatat di log (siapa & checkout mana, tanpa isinya).
routerAdd("GET", "/ib/admin/creds/{checkoutId}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const C = require(`${__hooks}/creds.js`);
  L.noStore(e);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  if (!C.ready()) return L.err(e, 503, "Penyimpanan data akun belum aktif.");
  const checkoutId = e.request.pathValue("checkoutId");
  const rec = C.find(checkoutId);
  if (!rec) return L.err(e, 404, "Data akun tidak ada (sudah dihapus otomatis atau belum diisi).");
  let d;
  try { d = C.open(rec.getString("blob")); } catch (x) {
    $app.logger().error("buka data akun gagal"); // kunci salah/berubah atau data rusak
    return L.err(e, 500, "Data akun tidak dapat dibaca (kunci enkripsi berubah?).");
  }
  $app.logger().info("data akun dibuka admin", "admin", u.id, "checkout", checkoutId);
  require(`${__hooks}/audit.js`).log($app, u, "creds.view", checkoutId, "membuka data akses akun (isi tidak dicatat)");
  const codes = $app.findRecordsByFilter("orders", "checkoutId = {:c}", "created", 50, 0, { c: checkoutId }).map((r) => r.getString("code"));
  return e.json(200, { checkoutId: checkoutId, orders: codes, username: d.u, password: d.p, codes: d.c });
});

// Cek cepat untuk admin: kunci terpasang dan enkripsi-dekripsi berjalan (uji ini WAJIB lolos sebelum membuka fitur ke pelanggan).
routerAdd("GET", "/ib/admin/creds-status", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const C = require(`${__hooks}/creds.js`);
  L.noStore(e);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  if (!C.ready()) return e.json(200, { keyReady: false, roundtrip: false });
  let ok = false;
  try { ok = C.open(C.seal({ t: "uji" })).t === "uji"; } catch (_) { ok = false; }
  return e.json(200, { keyReady: true, roundtrip: ok });
});

// Pesanan selesai/dibatalkan/dihapus -> hapus data akses bila tidak ada lagi pesanan berjalan di checkout yang sama.
onRecordAfterUpdateSuccess((e) => {
  try {
    const st = e.record.getString("status");
    if (st === "done" || st === "cancel") require(`${__hooks}/creds.js`).purgeIfDone(e.record.getString("checkoutId"));
  } catch (x) { $app.logger().error("hapus data akun gagal", "error", String(x)); }
  e.next();
}, "orders");

onRecordAfterDeleteSuccess((e) => {
  try { require(`${__hooks}/creds.js`).purgeIfDone(e.record.getString("checkoutId")); }
  catch (x) { $app.logger().error("hapus data akun gagal", "error", String(x)); }
  e.next();
}, "orders");

// Jaring pengaman tiap 30 menit: hapus data yang pesanannya sudah selesai/hilang, dan semua yang lebih tua dari batas usia.
cronAdd("indraa-creds-purge", "*/30 * * * *", () => {
  const C = require(`${__hooks}/creds.js`);
  try {
    const old = new Date(Date.now() - C.MAX_AGE_DAYS * 24 * 3600 * 1000).toISOString().replace("T", " ");
    $app.findRecordsByFilter("order_creds", "created < {:t}", "created", 200, 0, { t: old })
      .forEach((r) => { try { $app.delete(r); } catch (_) { /* abaikan */ } });
    $app.findRecordsByFilter("order_creds", "id != ''", "created", 200, 0)
      .forEach((r) => { try { C.purgeIfDone(r.getString("checkoutId")); } catch (_) { /* abaikan */ } });
  } catch (x) { $app.logger().error("pembersihan data akun gagal", "error", String(x)); }
});
