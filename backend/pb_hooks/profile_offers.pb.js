/// <reference path="../pb_data/types.d.ts" />
// Profil pengguna + pengajuan jual akun. Sama seperti indraa.pb.js: handler berjalan di runtime terpisah,
// jadi semua helper dimuat lewat require() DI DALAM handler (lihat lib.js).

// ======================= PROFIL =======================
// Ubah username dan username in-game. Email tidak bisa diubah dari sini (email = identitas login + terverifikasi).
routerAdd("PATCH", "/ib/auth/profile", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  const b = L.body(e);
  const username = L.str(b.username, 32);
  const ingame = L.str(b.ingame, 32);
  if (!L.SAFE_NAME.test(username) || !L.SAFE_NAME.test(ingame)) {
    return L.err(e, 400, "Username hanya boleh huruf, angka, spasi, . _ - (2-32 karakter).");
  }
  // Username yang sama dengan yang sekarang tidak diperiksa ulang (akun lama tetap bisa mengubah in-game).
  if (username !== u.getString("username") && L.reservedName(username) && !L.isAdmin(u)) {
    return L.err(e, 400, "Username ini tidak tersedia. Pilih username lain.");
  }
  try {
    u.set("username", username);
    u.set("ingame", ingame);
    $app.save(u);
  } catch (x) {
    $app.logger().error("ubah profil gagal", "error", String(x));
    return L.err(e, 400, "Profil gagal disimpan.");
  }
  L.noStore(e);
  return e.json(200, L.userOut(u));
});

// Ganti password dari dalam akun (perlu password lama). Semua sesi lain dicabut; perangkat ini mendapat token baru.
routerAdd("POST", "/ib/auth/change-password", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  const b = L.body(e);
  const oldPassword = String(b.oldPassword || "");
  const newPassword = String(b.newPassword || "");
  if (!oldPassword || !newPassword) return L.err(e, 400, "Kata sandi lama dan baru wajib diisi.");
  if (newPassword.length < 8 || newPassword.length > 71) return L.err(e, 400, "Kata sandi baru harus 8-71 karakter.");
  // Dibatasi supaya password lama tidak bisa ditebak dari sesi yang tercuri.
  if (!require(`${__hooks}/ratelimit.js`).hit($app, "pw:" + u.id, 10, 15 * 60 * 1000)) return L.err(e, 429, "Terlalu banyak percobaan. Coba lagi dalam 15 menit.");
  if (!u.validatePassword(oldPassword)) return L.err(e, 400, "Kata sandi lama salah.");
  if (newPassword === oldPassword) return L.err(e, 400, "Kata sandi baru harus berbeda dari yang lama.");
  try {
    u.setPassword(newPassword);
    u.refreshTokenKey(); // token lama di semua perangkat langsung tidak berlaku
    $app.save(u);
  } catch (x) {
    $app.logger().error("ganti kata sandi gagal", "error", String(x));
    return L.err(e, 400, "Kata sandi baru ditolak. Coba kata sandi lain.");
  }
  L.noStore(e);
  return e.json(200, L.sessionOut(u));
});

// ======================= PENGAJUAN JUAL AKUN =======================
// Pengguna mengajukan akun -> admin menilai -> bila disetujui, akun otomatis tayang di halaman Akun.
// Form TIDAK menerima password/email akun. Admin menghubungi penjual lewat WhatsApp untuk serah terima.
routerAdd("POST", "/ib/offers", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  const p = L.offerFields(L.body(e));
  if (p.error) return L.err(e, 400, p.error);

  const pending = $app.countRecords("account_offers", $dbx.hashExp({ uid: u.id, status: "pending" }));
  if (pending >= 3) return L.err(e, 429, "Anda masih punya 3 pengajuan yang menunggu. Tunggu penilaian admin dulu.");
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString().replace("T", " ");
  const today = $app.countRecords("account_offers", $dbx.exp("uid = {:u} AND created >= {:t}", { u: u.id, t: since }));
  if (today >= 5) return L.err(e, 429, "Batas pengajuan hari ini tercapai. Coba lagi besok.");

  const rec = new Record($app.findCollectionByNameOrId("account_offers"));
  Object.keys(p.fields).forEach((k) => rec.set(k, p.fields[k]));
  rec.set("uid", u.id);
  rec.set("user", u.getString("username"));
  rec.set("status", "pending");
  rec.set("adminNote", "");
  rec.set("listedId", "");
  $app.save(rec);
  require(`${__hooks}/push.js`).offerCreated($app, u.getString("username"), L.offerOut(rec));
  L.noStore(e);
  return e.json(200, L.offerOut(rec));
});

routerAdd("GET", "/ib/offers/mine", (e) => {
  const L = require(`${__hooks}/lib.js`);
  L.noStore(e);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  const list = $app.findRecordsByFilter("account_offers", "uid = {:uid}", "-created", 100, 0, { uid: u.id });
  return e.json(200, list.map((r) => L.offerOut(r)));
});

routerAdd("GET", "/ib/offers", (e) => {
  const L = require(`${__hooks}/lib.js`);
  L.noStore(e);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  const list = $app.findRecordsByFilter("account_offers", "id != ''", "-created", 500, 0);
  return e.json(200, list.map((r) => L.offerOut(r)));
});

// Admin menilai pengajuan. Body: { action: "approve" | "reject", harga?: <harga jual final>, adminNote?: "..." }
// approve = akun dibuat di daftar Akun (status tersedia) dengan harga final, lalu pengajuan ditandai disetujui.
// Dua perubahan itu satu transaksi, jadi tidak mungkin akun tayang dua kali.
routerAdd("PATCH", "/ib/offers/{id}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  const b = L.body(e);
  const action = L.str(b.action, 10);
  if (action !== "approve" && action !== "reject") return L.err(e, 400, "Aksi tidak valid.");
  const note = L.str(b.adminNote, 500);
  const id = e.request.pathValue("id");

  let state = "ok";
  let result = null;
  try {
    $app.runInTransaction((tx) => {
      let offer;
      try { offer = tx.findRecordById("account_offers", id); } catch (_) { state = "notfound"; return; }
      if (offer.getString("status") !== "pending") { state = "done"; return; }

      if (action === "approve") {
        let harga = offer.getInt("harga");
        if (b.harga !== undefined && b.harga !== null && b.harga !== "") {
          const n = Number(b.harga);
          if (!isFinite(n) || n < 1000 || n > 1000000000) { state = "badprice"; return; }
          harga = Math.round(n);
        }
        const acc = new Record(tx.findCollectionByNameOrId("accounts"));
        ["nama", "gamepass", "permanent", "fruitInv", "item", "title", "keterangan", "foto"].forEach((k) => acc.set(k, offer.getString(k)));
        acc.set("level", offer.getInt("level"));
        acc.set("harga", harga);
        acc.set("status", "tersedia");
        acc.set("reservedBy", "");
        acc.set("reservedAt", 0);
        tx.save(acc);
        offer.set("status", "approved");
        offer.set("listedId", acc.id);
      } else {
        offer.set("status", "rejected");
      }
      offer.set("adminNote", note);
      tx.save(offer);
      result = offer;
    });
  } catch (x) {
    $app.logger().error("nilai pengajuan gagal", "error", String(x));
    return L.err(e, 500, "Gagal memproses pengajuan.");
  }
  if (state === "notfound") return L.err(e, 404, "Pengajuan tidak ditemukan.");
  if (state === "done") return L.err(e, 409, "Pengajuan ini sudah dinilai.");
  if (state === "badprice") return L.err(e, 400, "Harga jual tidak valid.");
  // Penjual diberi tahu lewat email (antrean; gagal kirim tidak memengaruhi penilaian).
  const out = L.offerOut(result);
  require(`${__hooks}/audit.js`).log($app, u, "offer.review", result.getString("nama") || result.id, (out.status === "approved" ? "disetujui" : "ditolak") + " (penjual " + result.getString("user") + ")");
  require(`${__hooks}/mailer.js`).notifyOfferDecision($app, result.getString("uid"), result.getString("user"), out, out.status === "approved");
  require(`${__hooks}/push.js`).offerDecision($app, result.getString("uid"), out, out.status === "approved");
  return e.json(200, out);
});

// Admin boleh menghapus pengajuan apa pun. Penjual hanya boleh menarik pengajuan miliknya yang masih menunggu.
routerAdd("DELETE", "/ib/offers/{id}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  let rec;
  try { rec = $app.findRecordById("account_offers", e.request.pathValue("id")); } catch (_) { return L.err(e, 404, "Pengajuan tidak ditemukan."); }
  if (!L.isAdmin(u)) {
    if (rec.getString("uid") !== u.id) return L.err(e, 403, "Bukan pengajuan Anda.");
    if (rec.getString("status") !== "pending") return L.err(e, 403, "Pengajuan yang sudah dinilai tidak dapat ditarik.");
  }
  $app.delete(rec);
  if (L.isAdmin(u)) require(`${__hooks}/audit.js`).log($app, u, "offer.delete", rec.getString("nama") || rec.id, "penjual " + rec.getString("user"));
  return e.json(200, { ok: true });
});
