/// <reference path="../pb_data/types.d.ts" />
// Tambah kolom `size` (byte) dan `sha256` pada koleksi app_release, diisi otomatis dari lampiran APK di GitHub Releases
// oleh cron `indraaAppRelease`. Dipakai halaman /aplikasi di website. Aman dijalankan ulang: kolom yang sudah ada dilewati.
migrate((app) => {
  const c = app.findCollectionByNameOrId("app_release");
  let changed = false;
  if (!c.fields.getByName("size")) { c.fields.add(new NumberField({ name: "size" })); changed = true; }
  if (!c.fields.getByName("sha256")) { c.fields.add(new TextField({ name: "sha256", max: 64 })); changed = true; }
  if (changed) app.save(c);
}, (app) => {
  try {
    const c = app.findCollectionByNameOrId("app_release");
    c.fields.removeByName("size"); c.fields.removeByName("sha256");
    app.save(c);
  } catch (_) { /* koleksi sudah tidak ada */ }
});
