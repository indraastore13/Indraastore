/// <reference path="../pb_data/types.d.ts" />
// Pengajuan jual akun dari pengguna (fitur "Jual Akun"). Semua aturan API dikunci (hanya superuser):
// akses dari website selalu lewat route /ib/offers di pb_hooks/profile_offers.pb.js.
// Aman dijalankan ulang: tidak melakukan apa-apa jika koleksi sudah ada.
migrate((app) => {
  let exists = true;
  try { app.findCollectionByNameOrId("account_offers"); } catch (_) { exists = false; }
  if (exists) return;

  app.save(new Collection({
    type: "base",
    name: "account_offers",
    listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
    fields: [
      { type: "text", name: "uid", required: true, max: 32 },
      { type: "text", name: "user", max: 64 },
      { type: "text", name: "nama", required: true, max: 200 },
      { type: "number", name: "level", onlyInt: true },
      { type: "number", name: "harga", onlyInt: true },
      { type: "text", name: "gamepass", max: 2000 },
      { type: "text", name: "permanent", max: 2000 },
      { type: "text", name: "fruitInv", max: 2000 },
      { type: "text", name: "item", max: 2000 },
      { type: "text", name: "title", max: 2000 },
      { type: "text", name: "keterangan", max: 4000 },
      { type: "text", name: "foto", max: 6000 },
      { type: "text", name: "contact", max: 20 },
      { type: "select", name: "status", required: true, maxSelect: 1, values: ["pending", "approved", "rejected"] },
      { type: "text", name: "adminNote", max: 500 },
      { type: "text", name: "listedId", max: 32 },
      { type: "autodate", name: "created", onCreate: true, onUpdate: false },
    ],
    indexes: [
      "CREATE INDEX idx_account_offers_uid ON account_offers (uid)",
      "CREATE INDEX idx_account_offers_status ON account_offers (status)",
    ],
  }));
}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("account_offers")); } catch (_) { /* sudah tidak ada */ }
});
