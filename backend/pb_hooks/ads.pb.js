/// <reference path="../pb_data/types.d.ts" />
// Iklan slide di beranda: publik hanya membaca iklan yang sedang tayang, admin mengelola iklan di panel Iklan.
// Handler berjalan di runtime terpisah, jadi semua helper dimuat lewat require() DI DALAM handler.

// Publik (tanpa login): iklan aktif yang sedang dalam rentang tanggal, urut sesuai pengaturan admin.
routerAdd("GET", "/ib/ads", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const A = require(`${__hooks}/ads.js`);
  L.noStore(e);
  return e.json(200, { ads: A.publicList($app) });
});

// ======================= ADMIN =======================
routerAdd("GET", "/ib/ads/all", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const A = require(`${__hooks}/ads.js`);
  L.noStore(e);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  const list = $app.findRecordsByFilter("ads", "id != ''", "sort,-created", 500, 0);
  return e.json(200, list.map((r) => A.adOut(r)));
});

routerAdd("POST", "/ib/ads", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const A = require(`${__hooks}/ads.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  const p = A.adFields(L.body(e), false);
  if (p.error) return L.err(e, 400, p.error);
  if ($app.countRecords("ads") >= A.MAX_ADS) return L.err(e, 400, "Jumlah iklan sudah mencapai batas " + A.MAX_ADS + ". Hapus iklan lama dulu.");
  const rec = new Record($app.findCollectionByNameOrId("ads"));
  Object.keys(p.fields).forEach((k) => rec.set(k, p.fields[k]));
  try { $app.save(rec); } catch (x) {
    $app.logger().error("simpan iklan gagal", "error", String(x));
    return L.err(e, 400, "Iklan gagal disimpan.");
  }
  require(`${__hooks}/audit.js`).log($app, u, "ad.create", rec.getString("title") || rec.id, "");
  return e.json(200, A.adOut(rec));
});

routerAdd("PATCH", "/ib/ads/{id}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const A = require(`${__hooks}/ads.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  let rec;
  try { rec = $app.findRecordById("ads", e.request.pathValue("id")); } catch (_) { return L.err(e, 404, "Iklan tidak ditemukan."); }
  const b = L.body(e);
  // tujuan dan halaman diperiksa sebagai pasangan, jadi isi dari data tersimpan bila tidak dikirim
  if (b.target === undefined) b.target = rec.getString("target");
  if (b.page === undefined) b.page = rec.getString("page");
  const p = A.adFields(b, true);
  if (p.error) return L.err(e, 400, p.error);
  // tanggal mulai/berakhir divalidasi terhadap nilai yang sudah tersimpan juga
  const startsAt = p.fields.startsAt !== undefined ? p.fields.startsAt : rec.getInt("startsAt");
  const expiresAt = p.fields.expiresAt !== undefined ? p.fields.expiresAt : rec.getInt("expiresAt");
  if (startsAt && expiresAt && expiresAt <= startsAt) return L.err(e, 400, "Tanggal berakhir harus setelah tanggal mulai.");
  Object.keys(p.fields).forEach((k) => rec.set(k, p.fields[k]));
  try { $app.save(rec); } catch (x) {
    $app.logger().error("ubah iklan gagal", "error", String(x));
    return L.err(e, 400, "Iklan gagal disimpan.");
  }
  require(`${__hooks}/audit.js`).log($app, u, "ad.update", rec.getString("title") || rec.id, Object.keys(p.fields).join(", "));
  return e.json(200, A.adOut(rec));
});

routerAdd("DELETE", "/ib/ads/{id}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  let gone = "";
  try {
    const rec = $app.findRecordById("ads", e.request.pathValue("id"));
    gone = rec.getString("title") || rec.id;
    $app.delete(rec);
  } catch (_) { return L.err(e, 404, "Iklan tidak ditemukan."); }
  require(`${__hooks}/audit.js`).log($app, u, "ad.delete", gone, "");
  return e.json(200, { ok: true });
});
