/// <reference path="../pb_data/types.d.ts" />
// Kode promo: pembeli memeriksa kode di keranjang, admin mengelola kode di panel Promo.
// Handler berjalan di runtime terpisah, jadi semua helper dimuat lewat require() DI DALAM handler.
// Potongan sebenarnya dihitung ulang di POST /ib/orders (indraa.pb.js); route cek di bawah hanya untuk pratinjau.

// Pratinjau potongan untuk isi keranjang saat ini. Body: { code, items: [{ serviceId }] }
routerAdd("POST", "/ib/promo/check", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const P = require(`${__hooks}/promo.js`);
  L.noStore(e);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  // Tanpa batas ini, pengguna mana pun bisa menebak kode promo berulang-ulang.
  if (!require(`${__hooks}/ratelimit.js`).hit($app, "promo:" + u.id, 30, 10 * 60 * 1000)) return L.err(e, 429, "Terlalu banyak pengecekan kode promo. Coba lagi dalam beberapa menit.");
  const b = L.body(e);
  const items = Array.isArray(b.items) ? b.items : [];
  if (items.length < 1 || items.length > 30) return L.err(e, 400, "Keranjang kosong atau terlalu banyak item.");

  const priced = P.priceLines(items, L.settingsOut(L.settingsRecord($app)), $app);
  if (priced.error) return L.err(e, 400, priced.error);
  const subtotal = P.subtotalOf(priced.lines);

  const ev = P.evaluate($app, b.code, u.id, subtotal);
  if (!ev.ok) return L.err(e, 400, ev.error);
  return e.json(200, { code: ev.code, subtotal: subtotal, discount: ev.discount, total: subtotal - ev.discount });
});

// Banner promo di beranda (publik, tanpa login). Hanya promo yang dicentang "Tampilkan di beranda".
routerAdd("GET", "/ib/promo/featured", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const P = require(`${__hooks}/promo.js`);
  L.noStore(e);
  return e.json(200, { promo: P.featuredPromo($app) });
});

// ======================= ADMIN =======================
routerAdd("GET", "/ib/promos", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const P = require(`${__hooks}/promo.js`);
  L.noStore(e);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  const stats = P.statsByCode($app);
  const list = $app.findRecordsByFilter("promo_codes", "id != ''", "-created", 500, 0);
  return e.json(200, list.map((r) => P.promoOut(r, stats[r.getString("code")])));
});

routerAdd("POST", "/ib/promos", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const P = require(`${__hooks}/promo.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  const p = P.promoFields(L.body(e), false);
  if (p.error) return L.err(e, 400, p.error);
  if (P.findPromo($app, p.fields.code)) return L.err(e, 400, "Kode " + p.fields.code + " sudah ada.");
  const rec = new Record($app.findCollectionByNameOrId("promo_codes"));
  Object.keys(p.fields).forEach((k) => rec.set(k, p.fields[k]));
  try { $app.save(rec); } catch (x) {
    $app.logger().error("simpan promo gagal", "error", String(x));
    return L.err(e, 400, "Kode promo gagal disimpan.");
  }
  require(`${__hooks}/audit.js`).log($app, u, "promo.create", rec.getString("code"), "");
  return e.json(200, P.promoOut(rec, null));
});

// Kode tidak bisa diubah setelah dibuat (riwayat pemakaian dicatat per kode). Untuk kode baru, buat promo baru.
routerAdd("PATCH", "/ib/promos/{id}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const P = require(`${__hooks}/promo.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  let rec;
  try { rec = $app.findRecordById("promo_codes", e.request.pathValue("id")); } catch (_) { return L.err(e, 404, "Kode promo tidak ditemukan."); }
  const b = L.body(e);
  delete b.code;
  if (b.type === undefined) b.type = rec.getString("type"); // nilai potongan divalidasi sesuai jenisnya
  const p = P.promoFields(b, true);
  if (p.error) return L.err(e, 400, p.error);
  // tanggal mulai/berakhir divalidasi terhadap nilai yang sudah tersimpan juga
  const startsAt = p.fields.startsAt !== undefined ? p.fields.startsAt : rec.getInt("startsAt");
  const expiresAt = p.fields.expiresAt !== undefined ? p.fields.expiresAt : rec.getInt("expiresAt");
  if (startsAt && expiresAt && expiresAt <= startsAt) return L.err(e, 400, "Tanggal berakhir harus setelah tanggal mulai.");
  Object.keys(p.fields).forEach((k) => rec.set(k, p.fields[k]));
  try { $app.save(rec); } catch (x) {
    $app.logger().error("ubah promo gagal", "error", String(x));
    return L.err(e, 400, "Kode promo gagal disimpan.");
  }
  require(`${__hooks}/audit.js`).log($app, u, "promo.update", rec.getString("code"), Object.keys(p.fields).join(", "));
  return e.json(200, P.promoOut(rec, P.statsByCode($app)[rec.getString("code")]));
});

// Pesanan lama tetap menyimpan kode dan potongannya; hanya kodenya yang hilang dari daftar.
routerAdd("DELETE", "/ib/promos/{id}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  let gone = "";
  try {
    const rec = $app.findRecordById("promo_codes", e.request.pathValue("id"));
    gone = rec.getString("code");
    $app.delete(rec);
  } catch (_) { return L.err(e, 404, "Kode promo tidak ditemukan."); }
  require(`${__hooks}/audit.js`).log($app, u, "promo.delete", gone, "");
  return e.json(200, { ok: true });
});
