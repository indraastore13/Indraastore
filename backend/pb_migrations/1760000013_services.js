/// <reference path="../pb_data/types.d.ts" />
// Daftar layanan pindah dari file (services.ts / catalog.js) ke tabel `services`, supaya admin bisa menambah, mengubah,
// menyembunyikan, dan menghapus layanan dari panel tanpa mengedit kode.
//   sid      = nomor layanan yang dipakai pesanan (orders.serviceId) dan pengaturan toko (harga/stok). Tidak pernah berubah.
//   active   = false -> disembunyikan dari pembeli, dan tidak bisa dipesan.
//   sort     = urutan tampil.
// Tabel diisi SEKALI dari pb_hooks/catalog.js; harga yang pernah diubah admin (store_settings.prices) ikut terbawa.
// Aman dijalankan ulang: koleksi yang sudah ada tidak dibuat lagi, dan data tidak diisi ulang bila tabel sudah berisi.
migrate((app) => {
  let col = null;
  try { col = app.findCollectionByNameOrId("services"); } catch (_) { col = null; }
  if (!col) {
    col = new Collection({
      type: "base",
      name: "services",
      // Semua akses lewat route kustom (pb_hooks/services.pb.js): aturan API dikunci.
      listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
      fields: [
        { type: "number", name: "sid", required: true, onlyInt: true, min: 1 },
        { type: "text", name: "name", required: true, max: 120 },
        { type: "number", name: "price", onlyInt: true, min: 0 },
        { type: "text", name: "category", max: 40 },
        { type: "text", name: "sub", max: 40 },
        { type: "text", name: "tag", max: 80 },
        { type: "text", name: "badge", max: 200 },
        { type: "bool", name: "active" },
        { type: "number", name: "sort", onlyInt: true },
      ],
      indexes: ["CREATE UNIQUE INDEX idx_services_sid ON services (sid)"],
    });
    app.save(col);
  }

  if (app.countRecords("services") > 0) return;

  // Harga override admin yang sudah ada.
  let prices = {};
  try {
    const st = app.findFirstRecordByFilter("store_settings", "id != ''");
    prices = JSON.parse(st.getString("prices") || "{}") || {};
  } catch (_) { prices = {}; }

  const seed = require(`${__hooks}/catalog.js`);
  const target = app.findCollectionByNameOrId("services");
  seed.forEach((s, i) => {
    const rec = new Record(target);
    const o = prices[String(s.id)];
    rec.set("sid", s.id);
    rec.set("name", s.name);
    rec.set("price", typeof o === "number" && isFinite(o) && o >= 0 ? Math.round(o) : s.price);
    rec.set("category", s.category);
    rec.set("sub", s.sub || s.category);
    rec.set("tag", s.tag || "");
    rec.set("badge", s.badge || "");
    rec.set("active", true);
    rec.set("sort", i + 1);
    app.save(rec);
  });
}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("services")); } catch (_) { /* sudah tidak ada */ }
});
