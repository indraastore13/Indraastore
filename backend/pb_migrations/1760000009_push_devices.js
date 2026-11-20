/// <reference path="../pb_data/types.d.ts" />
// Token perangkat untuk notifikasi push (FCM) di aplikasi Android.
// Aturan API dikunci (hanya superuser); aplikasi mendaftarkan token lewat route /ib/push/register.
// Aman dijalankan ulang.
migrate((app) => {
  try { app.findCollectionByNameOrId("devices"); return; } catch (_) { /* belum ada: buat */ }
  app.save(new Collection({
    type: "base",
    name: "devices",
    listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
    fields: [
      { type: "text", name: "token", required: true, max: 4096 },
      { type: "text", name: "uid", required: true, max: 32 },
      { type: "text", name: "platform", max: 16 },
      { type: "number", name: "seen", onlyInt: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_devices_token ON devices (token)",
      "CREATE INDEX idx_devices_uid ON devices (uid)",
    ],
  }));
}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("devices")); } catch (_) { /* sudah tidak ada */ }
});
