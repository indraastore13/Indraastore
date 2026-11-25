/// <reference path="../pb_data/types.d.ts" />
// Iklan slide di beranda (gambar promo, akun, atau item limited) yang dikelola admin di panel Iklan.
// Semua aturan API dikunci (hanya superuser): akses dari website selalu lewat route /ib/ads di pb_hooks/ads.pb.js.
// Aman dijalankan ulang: tidak melakukan apa-apa jika koleksi sudah ada.
migrate((app) => {
  let exists = true;
  try { app.findCollectionByNameOrId("ads"); } catch (_) { exists = false; }
  if (exists) return;

  app.save(new Collection({
    type: "base",
    name: "ads",
    listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
    fields: [
      { type: "text", name: "title", max: 80 },
      { type: "text", name: "image", required: true, max: 2000 },
      { type: "select", name: "target", required: true, maxSelect: 1, values: ["none", "page", "wa"] },
      { type: "text", name: "page", max: 20 },
      { type: "text", name: "waText", max: 300 },
      { type: "number", name: "sort", onlyInt: true },
      { type: "bool", name: "active" },
      { type: "number", name: "startsAt" },
      { type: "number", name: "expiresAt" },
      { type: "autodate", name: "created", onCreate: true, onUpdate: false },
    ],
    indexes: ["CREATE INDEX idx_ads_sort ON ads (sort)"],
  }));
}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("ads")); } catch (_) { /* sudah tidak ada */ }
});
