// Catatan aktivitas admin. Dimuat dari DALAM handler dengan: require(`${__hooks}/audit.js`).log($app, admin, aksi, sasaran, ringkasan)
//
// Aturan:
//  - Tidak pernah melempar galat: gagal mencatat TIDAK boleh menggagalkan aksi admin (hanya masuk log server).
//  - Jangan pernah mengisi ringkasan dengan password, backup code, atau isi data akses akun. Cukup siapa/apa/berapa.
//  - Hanya aksi yang BERHASIL yang dicatat (panggil setelah penyimpanan sukses).

const MAX_AGE_DAYS = 180;

function clip(v, n) {
  return String(v === undefined || v === null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
}

function log(app, admin, action, target, summary) {
  try {
    const rec = new Record(app.findCollectionByNameOrId("admin_logs"));
    rec.set("adminId", admin ? admin.id : "");
    rec.set("admin", admin ? clip(admin.getString("username") || admin.email(), 64) : "");
    rec.set("action", clip(action, 40));
    rec.set("target", clip(target, 120));
    rec.set("summary", clip(summary, 300));
    app.save(rec);
  } catch (x) {
    try { $app.logger().warn("catatan aktivitas gagal disimpan", "error", String(x)); } catch (_) { /* abaikan */ }
  }
}

function out(r) {
  return {
    id: r.id,
    adminId: r.getString("adminId"),
    admin: r.getString("admin"),
    action: r.getString("action"),
    target: r.getString("target"),
    summary: r.getString("summary"),
    createdAtMs: new Date(r.getDateTime("created").string().replace(" ", "T")).getTime(),
  };
}

// Batas waktu simpan dalam format kolom `created` PocketBase ("YYYY-MM-DD HH:MM:SS.mmmZ").
function cutoff() {
  return new Date(Date.now() - MAX_AGE_DAYS * 86400000).toISOString().replace("T", " ");
}

module.exports = { log, out, cutoff, clip, MAX_AGE_DAYS };
