/// <reference path="../pb_data/types.d.ts" />
// Verifikasi email dengan kode + reset password.
//  1) koleksi `email_codes` (kode sekali pakai, hanya HASH yang disimpan; semua aturan API dikunci = hanya superuser)
//  2) users: wajib terverifikasi untuk login lewat jalur bawaan PocketBase juga
//  3) akun yang SUDAH ADA sebelum fitur ini ditandai terverifikasi, supaya tidak ada yang terkunci (termasuk admin)
migrate((app) => {
  // ---- 1) kode verifikasi ----
  let exists = true;
  try { app.findCollectionByNameOrId("email_codes"); } catch (_) { exists = false; }
  if (!exists) {
    app.save(new Collection({
      type: "base",
      name: "email_codes",
      listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
      fields: [
        { type: "text", name: "email", required: true, max: 200 },
        { type: "select", name: "purpose", required: true, maxSelect: 1, values: ["verify", "reset"] },
        { type: "text", name: "codeHash", max: 128 },
        { type: "text", name: "salt", max: 64 },
        { type: "text", name: "ticketHash", max: 128 },
        { type: "number", name: "expiresAt" },
        { type: "number", name: "attempts", onlyInt: true },
        { type: "number", name: "lastSentAt" },
        { type: "number", name: "windowStart" },
        { type: "number", name: "sentCount", onlyInt: true },
        { type: "autodate", name: "created", onCreate: true, onUpdate: false },
      ],
      indexes: [
        "CREATE UNIQUE INDEX idx_email_codes_email_purpose ON email_codes (email, purpose)",
        "CREATE INDEX idx_email_codes_lastSentAt ON email_codes (lastSentAt)",
      ],
    }));
  }

  // ---- 2) users: jalur login bawaan PocketBase hanya untuk akun terverifikasi ----
  const users = app.findCollectionByNameOrId("users");
  users.authRule = "verified = true";
  try { users.otp.enabled = false; } catch (_) { /* versi PocketBase tanpa properti ini */ }
  app.save(users);

  // ---- 3) akun lama dianggap terverifikasi (mereka mendaftar sebelum ada verifikasi) ----
  app.db().newQuery("UPDATE users SET verified = 1 WHERE verified IS NOT 1").execute();
}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("email_codes")); } catch (_) { /* sudah tidak ada */ }
  try {
    const users = app.findCollectionByNameOrId("users");
    users.authRule = "";
    app.save(users);
  } catch (_) { /* abaikan */ }
});
