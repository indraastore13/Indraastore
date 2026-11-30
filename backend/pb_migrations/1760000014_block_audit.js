/// <reference path="../pb_data/types.d.ts" />
// Dua hal untuk panel admin:
//  1) users: field `blocked` (diblokir) dan `blockedNote` (catatan internal admin, tidak pernah dikirim ke pengguna).
//     Jalur login bawaan PocketBase ikut menolak akun yang diblokir.
//  2) koleksi `admin_logs`: catatan aktivitas admin (siapa, melakukan apa, pada apa). Semua aturan API dikunci;
//     akses dari website lewat GET /ib/admin/logs (pb_hooks/admin_tools.pb.js).
// Aman dijalankan ulang: bagian yang sudah ada dilewati. Data yang ada tidak diubah.
migrate((app) => {
  // ---- 1) users ----
  const users = app.findCollectionByNameOrId("users");
  let changed = false;
  if (!users.fields.getByName("blocked")) { users.fields.add(new BoolField({ name: "blocked" })); changed = true; }
  if (!users.fields.getByName("blockedNote")) { users.fields.add(new TextField({ name: "blockedNote", max: 200 })); changed = true; }
  if (changed) app.save(users);

  // Aturan login bawaan dipasang terpisah (setelah field tersimpan) dan tidak boleh menggagalkan migrasi.
  try {
    const u2 = app.findCollectionByNameOrId("users");
    u2.authRule = "verified = true && blocked = false";
    app.save(u2);
  } catch (x) {
    console.log("authRule users tidak diubah:", String(x));
  }

  // ---- 2) catatan aktivitas admin ----
  let exists = true;
  try { app.findCollectionByNameOrId("admin_logs"); } catch (_) { exists = false; }
  if (exists) return;
  app.save(new Collection({
    type: "base",
    name: "admin_logs",
    listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
    fields: [
      { type: "text", name: "adminId", max: 32 },
      { type: "text", name: "admin", max: 64 },
      { type: "text", name: "action", required: true, max: 40 },
      { type: "text", name: "target", max: 120 },
      { type: "text", name: "summary", max: 300 },
      { type: "autodate", name: "created", onCreate: true, onUpdate: false },
    ],
    indexes: ["CREATE INDEX idx_admin_logs_created ON admin_logs (created)"],
  }));
}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("admin_logs")); } catch (_) { /* sudah tidak ada */ }
  try {
    const users = app.findCollectionByNameOrId("users");
    users.authRule = "verified = true";
    ["blocked", "blockedNote"].forEach((n) => { const f = users.fields.getByName(n); if (f) users.fields.removeById(f.id); });
    app.save(users);
  } catch (_) { /* abaikan */ }
});
