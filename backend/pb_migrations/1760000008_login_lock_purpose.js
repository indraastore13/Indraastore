/// <reference path="../pb_data/types.d.ts" />
// Menambahkan tujuan "login" di email_codes. Barisnya dipakai sebagai penghitung gagal-login per email
// (batas 5 kali salah -> dikunci 15 menit). Aman dijalankan walau migrasi lain sudah menambah nilai lain.
migrate((app) => {
  const col = app.findCollectionByNameOrId("email_codes");
  const f = col.fields.getByName("purpose");
  const vals = Array.isArray(f.values) ? f.values.slice() : [];
  if (vals.indexOf("login") === -1) vals.push("login");
  f.values = vals;
  app.save(col);
}, (app) => {
  try {
    const col = app.findCollectionByNameOrId("email_codes");
    const f = col.fields.getByName("purpose");
    f.values = (f.values || []).filter((v) => v !== "login");
    app.save(col);
  } catch (_) { /* abaikan */ }
});
