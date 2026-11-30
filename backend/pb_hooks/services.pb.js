/// <reference path="../pb_data/types.d.ts" />
// Layanan yang dijual: pembeli membaca daftar publik, admin menambah/mengubah/menyembunyikan/menghapus.
// Handler berjalan di runtime terpisah, jadi semua helper dimuat lewat require() DI DALAM handler.

// Daftar layanan. Publik: hanya yang aktif. Admin dengan ?all=1: semuanya (termasuk yang disembunyikan).
routerAdd("GET", "/ib/services", (e) => {
  const L = require(`${__hooks}/lib.js`);
  L.noStore(e);
  let filter = "active = true";
  if (e.request.url.query().get("all") === "1") {
    const u = L.currentUser(e);
    if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
    if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
    filter = "id != ''";
  }
  const rows = $app.findRecordsByFilter("services", filter, "+sort,+sid", 2000, 0);
  return e.json(200, rows.map(L.serviceOut));
});

routerAdd("POST", "/ib/services", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const S = require(`${__hooks}/services.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  const p = S.parse(L.body(e), null);
  if (p.error) return L.err(e, 400, p.error);

  let out = null;
  let tooMany = false;
  $app.runInTransaction((tx) => {
    if (tx.countRecords("services") >= S.MAX_SERVICES) { tooMany = true; return; }
    const top = tx.findRecordsByFilter("services", "id != ''", "-sid", 1, 0);
    const last = tx.findRecordsByFilter("services", "id != ''", "-sort", 1, 0);
    const rec = new Record(tx.findCollectionByNameOrId("services"));
    rec.set("sid", (top.length ? top[0].getInt("sid") : 0) + 1);
    rec.set("sort", (last.length ? last[0].getInt("sort") : 0) + 1);
    Object.keys(p.vals).forEach((k) => rec.set(k, p.vals[k]));
    tx.save(rec);
    S.mirrorPrice(tx, rec.getInt("sid"), rec.getInt("price"));
    out = L.serviceOut(rec);
  });
  if (tooMany) return L.err(e, 400, "Jumlah layanan sudah mencapai batas.");
  require(`${__hooks}/audit.js`).log($app, u, "service.create", out.name, "harga " + out.price + ", kategori " + out.category);
  return e.json(200, out);
});

routerAdd("PATCH", "/ib/services/{id}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const S = require(`${__hooks}/services.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");

  let out = null;
  let problem = null;
  $app.runInTransaction((tx) => {
    const rec = S.findRec(tx, e.request.pathValue("id"));
    if (!rec) { problem = [404, "Layanan tidak ditemukan."]; return; }
    const p = S.parse(L.body(e), L.serviceOut(rec));
    if (p.error) { problem = [400, p.error]; return; }
    Object.keys(p.vals).forEach((k) => rec.set(k, p.vals[k]));
    tx.save(rec);
    if (p.vals.price !== undefined) S.mirrorPrice(tx, rec.getInt("sid"), rec.getInt("price"));
    out = L.serviceOut(rec);
  });
  if (problem) return L.err(e, problem[0], problem[1]);
  require(`${__hooks}/audit.js`).log($app, u, "service.update", out.name, "harga " + out.price + (out.active ? "" : ", disembunyikan"));
  return e.json(200, out);
});

routerAdd("DELETE", "/ib/services/{id}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const S = require(`${__hooks}/services.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");

  let found = true;
  let gone = "";
  $app.runInTransaction((tx) => {
    const rec = S.findRec(tx, e.request.pathValue("id"));
    if (!rec) { found = false; return; }
    const sid = rec.getInt("sid");
    gone = rec.getString("name");
    tx.delete(rec);
    S.forget(tx, sid); // pesanan lama tetap menyimpan nama dan harganya sendiri; hanya cermin harga dan stok yang dibersihkan
  });
  if (!found) return L.err(e, 404, "Layanan tidak ditemukan.");
  require(`${__hooks}/audit.js`).log($app, u, "service.delete", gone, "");
  return e.json(200, { ok: true });
});
