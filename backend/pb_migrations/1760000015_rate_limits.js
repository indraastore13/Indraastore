/// <reference path="../pb_data/types.d.ts" />
// Penghitung pembatas laju per kunci (mis. "promo:<id pengguna>"). Dipakai pb_hooks/ratelimit.js untuk membatasi
// tebakan kode promo, spam pesanan, dan percobaan ganti password. Semua aturan API dikunci (hanya superuser).
// Aman dijalankan ulang: tidak melakukan apa-apa jika koleksi sudah ada.
migrate((app) => {
  let exists = true;
  try { app.findCollectionByNameOrId("rate_limits"); } catch (_) { exists = false; }
  if (exists) return;
  app.save(new Collection({
    type: "base",
    name: "rate_limits",
    listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
    fields: [
      { type: "text", name: "key", required: true, max: 120 },
      { type: "number", name: "count", onlyInt: true },
      { type: "number", name: "windowStart" },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_rate_limits_key ON rate_limits (key)",
      "CREATE INDEX idx_rate_limits_window ON rate_limits (windowStart)",
    ],
  }));
}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("rate_limits")); } catch (_) { /* sudah tidak ada */ }
});
