/// <reference path="../pb_data/types.d.ts" />
// Alat admin: blokir/buka blokir pengguna dan daftar catatan aktivitas admin.
// Handler berjalan di runtime terpisah, jadi semua helper dimuat lewat require() DI DALAM handler.

// Blokir atau buka blokir. Body: { blocked: true|false, note?: "catatan internal" }.
// Pengguna yang diblokir: tidak bisa masuk, semua sesi lamanya langsung tidak berlaku, tidak bisa membuat pesanan.
// Admin tidak bisa memblokir dirinya sendiri atau admin lain.
routerAdd("PATCH", "/ib/users/{uid}/block", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const A = require(`${__hooks}/audit.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  const b = L.body(e);
  if (typeof b.blocked !== "boolean") return L.err(e, 400, "Status blokir tidak valid.");
  const note = L.str(b.note, 200);

  const uid = e.request.pathValue("uid");
  if (uid === u.id) return L.err(e, 400, "Tidak dapat memblokir akun sendiri.");
  let target;
  try { target = $app.findRecordById("users", uid); } catch (_) { return L.err(e, 404, "Pengguna tidak ditemukan."); }
  if (L.isAdmin(target)) return L.err(e, 400, "Akun admin tidak dapat diblokir dari sini.");

  const was = target.getBool("blocked");
  target.set("blocked", b.blocked);
  target.set("blockedNote", b.blocked ? note : "");
  if (b.blocked && !was) target.refreshTokenKey(); // token yang sudah beredar di semua perangkat langsung tidak berlaku
  try { $app.save(target); } catch (x) {
    $app.logger().error("blokir pengguna gagal disimpan", "error", String(x));
    return L.err(e, 500, "Gagal menyimpan perubahan.");
  }
  if (was !== b.blocked) {
    A.log($app, u, b.blocked ? "user.block" : "user.unblock", target.getString("username"), b.blocked ? (note ? "alasan: " + note : "tanpa catatan") : "");
  }
  L.noStore(e);
  return e.json(200, L.userOut(target));
});

// Catatan aktivitas admin, terbaru dulu. Query: page (mulai 1), perPage (maks 100, bawaan 50), type (awalan aksi, mis. "order").
routerAdd("GET", "/ib/admin/logs", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const A = require(`${__hooks}/audit.js`);
  L.noStore(e);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");

  const q = e.request.url.query();
  let page = parseInt(q.get("page"), 10);
  let per = parseInt(q.get("perPage"), 10);
  if (!isFinite(page) || page < 1) page = 1;
  if (page > 1000) page = 1000;
  if (!isFinite(per) || per < 1) per = 50;
  if (per > 100) per = 100;
  const type = L.str(q.get("type"), 20).replace(/[^a-z.]/g, "");

  const rows = type
    ? $app.findRecordsByFilter("admin_logs", "action ~ {:t}", "-created", per + 1, (page - 1) * per, { t: type + "." })
    : $app.findRecordsByFilter("admin_logs", "id != ''", "-created", per + 1, (page - 1) * per);
  const more = rows.length > per;
  return e.json(200, { logs: rows.slice(0, per).map(A.out), hasMore: more, page: page, perPage: per, keepDays: A.MAX_AGE_DAYS });
});

// Catatan lebih tua dari batas simpan dihapus tiap hari (supaya tabel tidak membengkak).
cronAdd("indraaAuditCleanup", "23 3 * * *", () => {
  const A = require(`${__hooks}/audit.js`);
  try {
    $app.db().newQuery("DELETE FROM admin_logs WHERE created < {:t}").bind({ t: A.cutoff() }).execute();
  } catch (x) {
    $app.logger().warn("pembersihan catatan aktivitas gagal", "error", String(x));
  }
});
