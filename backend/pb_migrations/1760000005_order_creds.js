/// <reference path="../pb_data/types.d.ts" />
// Data akses akun pelanggan untuk layanan joki (username, password, 2 backup code).
// Isinya TIDAK pernah disimpan polos: kolom `blob` berisi hasil enkripsi AES-256 (kunci ada di environment server,
// bukan di database/backup). Semua aturan API dikunci (hanya superuser); akses website selalu lewat route /ib
// di pb_hooks/creds.pb.js. Data dihapus otomatis saat semua pesanan dalam satu checkout selesai/dibatalkan.
// Aman dijalankan ulang: tidak melakukan apa-apa jika koleksi sudah ada.
migrate((app) => {
  let exists = true;
  try { app.findCollectionByNameOrId("order_creds"); } catch (_) { exists = false; }
  if (exists) return;

  app.save(new Collection({
    type: "base",
    name: "order_creds",
    listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
    fields: [
      { type: "text", name: "checkoutId", required: true, max: 32 },
      { type: "text", name: "uid", required: true, max: 32 },
      { type: "text", name: "blob", required: true, max: 4000 },
      { type: "autodate", name: "created", onCreate: true, onUpdate: false },
      { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_order_creds_checkout ON order_creds (checkoutId)",
      "CREATE INDEX idx_order_creds_uid ON order_creds (uid)",
    ],
  }));
}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("order_creds")); } catch (_) { /* sudah tidak ada */ }
});
