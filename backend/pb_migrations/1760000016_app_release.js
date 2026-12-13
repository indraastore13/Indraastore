/// <reference path="../pb_data/types.d.ts" />
// Info rilis aplikasi Android (satu baris, key = "main"). Diisi otomatis dari GitHub Releases oleh cron `indraaAppRelease`
// (pb_hooks/appversion.pb.js). Kolom `minVersion` diisi MANUAL lewat dashboard PocketBase: aplikasi dengan versi di bawahnya
// dipaksa update. Semua aturan API dikunci (hanya superuser); aplikasi membaca lewat GET /ib/app/version.
// Aman dijalankan ulang: tidak melakukan apa-apa jika koleksi sudah ada.
migrate((app) => {
  let exists = true;
  try { app.findCollectionByNameOrId("app_release"); } catch (_) { exists = false; }
  if (exists) return;
  app.save(new Collection({
    type: "base",
    name: "app_release",
    listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
    fields: [
      { type: "text", name: "key", required: true, max: 20 },
      { type: "text", name: "latest", max: 40 },
      { type: "text", name: "url", max: 500 },
      { type: "text", name: "notes", max: 2000 },
      { type: "text", name: "published", max: 40 },
      { type: "text", name: "minVersion", max: 40 },
      { type: "number", name: "checkedAt" },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_app_release_key ON app_release (key)"],
  }));
}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("app_release")); } catch (_) { /* sudah tidak ada */ }
});
