/// <reference path="../pb_data/types.d.ts" />
// Skema database Indraa Store.
// Aman dijalankan di PocketBase yang sudah berisi koleksi lama (users, orders kosong, dst).
// Semua akses dari frontend lewat route kustom (pb_hooks/indraa.pb.js), jadi SEMUA aturan API
// koleksi dikunci (null = hanya superuser). Kecuali `uploads` yang file-nya harus bisa dilihat publik.
migrate((app) => {
  // ---- koleksi lama yang namanya bentrok: hapus HANYA jika kosong ----
  // (PocketBase toko lama punya `orders` dengan struktur berbeda. Isi data = migrasi dihentikan agar tidak ada yang hilang.)
  let oldOrders = null;
  try { oldOrders = app.findCollectionByNameOrId("orders"); } catch (_) { oldOrders = null; }
  if (oldOrders) {
    const n = app.countRecords("orders");
    if (n > 0) {
      throw new Error("Koleksi lama 'orders' berisi " + n + " data. Migrasi dihentikan supaya data tidak hilang; backup/pindahkan dulu.");
    }
    app.delete(oldOrders);
  }

  // ---- users (koleksi auth bawaan): tambah field yang belum ada + kunci semua rule ----
  // Data pengguna yang sudah ada tidak disentuh.
  const users = app.findCollectionByNameOrId("users");
  if (!users.fields.getByName("username")) users.fields.add(new TextField({ name: "username", max: 32 }));
  if (!users.fields.getByName("ingame")) users.fields.add(new TextField({ name: "ingame", max: 32 }));
  const role = users.fields.getByName("role");
  if (!role) {
    users.fields.add(new SelectField({ name: "role", values: ["user", "admin"], maxSelect: 1 }));
  } else if (role.type() === "select") {
    // field role sudah ada (select): pastikan nilai "user" dan "admin" tersedia
    const cur = [];
    for (let i = 0; i < role.values.length; i++) cur.push(role.values[i]);
    ["user", "admin"].forEach((v) => { if (cur.indexOf(v) < 0) cur.push(v); });
    role.values = cur;
    role.maxSelect = 1;
  }
  users.listRule = null;
  users.viewRule = null;
  users.createRule = null;
  users.updateRule = null;
  users.deleteRule = null;
  app.save(users);

  const created = { type: "autodate", name: "created", onCreate: true, onUpdate: false };

  // ---- pengaturan toko (satu record) ----
  app.save(new Collection({
    type: "base",
    name: "store_settings",
    fields: [
      { type: "bool", name: "storeOpen" },
      { type: "json", name: "prices", maxSize: 2000000 },
      { type: "json", name: "fruitStock", maxSize: 2000000 },
      { type: "number", name: "orderSeq", onlyInt: true },
    ],
  }));

  // ---- pesanan ----
  app.save(new Collection({
    type: "base",
    name: "orders",
    fields: [
      { type: "text", name: "code", required: true, max: 32 },
      { type: "text", name: "user", max: 64 },
      { type: "text", name: "uid", required: true, max: 32 },
      { type: "number", name: "serviceId", onlyInt: true },
      { type: "text", name: "service", max: 200 },
      { type: "number", name: "price", onlyInt: true },
      { type: "select", name: "status", required: true, maxSelect: 1, values: ["pending", "process", "done", "cancel"] },
      { type: "text", name: "date", max: 16 },
      { type: "text", name: "ingame", max: 32 },
      { type: "text", name: "note", max: 500 },
      created,
    ],
    indexes: [
      "CREATE INDEX idx_orders_uid ON orders (uid)",
      "CREATE INDEX idx_orders_status ON orders (status)",
    ],
  }));

  // ---- akun yang dijual ----
  app.save(new Collection({
    type: "base",
    name: "accounts",
    fields: [
      { type: "text", name: "nama", max: 200 },
      { type: "number", name: "level", onlyInt: true },
      { type: "number", name: "harga", onlyInt: true },
      { type: "select", name: "status", required: true, maxSelect: 1, values: ["tersedia", "terjual", "reserved"] },
      { type: "text", name: "gamepass", max: 2000 },
      { type: "text", name: "permanent", max: 2000 },
      { type: "text", name: "fruitInv", max: 2000 },
      { type: "text", name: "item", max: 2000 },
      { type: "text", name: "title", max: 2000 },
      { type: "text", name: "keterangan", max: 4000 },
      { type: "text", name: "foto", max: 6000 },
      { type: "text", name: "reservedBy", max: 32 },
      { type: "number", name: "reservedAt", onlyInt: true },
      created,
    ],
  }));

  // ---- testimoni ----
  app.save(new Collection({
    type: "base",
    name: "testimoni",
    fields: [
      { type: "text", name: "nama", max: 64 },
      { type: "text", name: "uid", max: 32 },
      { type: "text", name: "layanan", max: 200 },
      { type: "text", name: "rating", max: 4 },
      { type: "text", name: "foto", max: 2000 },
      { type: "text", name: "pesan", max: 1000 },
      created,
    ],
    indexes: ["CREATE INDEX idx_testimoni_uid ON testimoni (uid)"],
  }));

  // ---- unggahan gambar (foto akun & testimoni) ----
  app.save(new Collection({
    type: "base",
    name: "uploads",
    viewRule: "", // publik: URL file /api/files/uploads/... bisa dibuka siapa saja
    fields: [
      {
        type: "file", name: "file", required: true, maxSelect: 1, maxSize: 5242880,
        mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
      },
      created,
    ],
  }));
}, (app) => {
  ["uploads", "testimoni", "accounts", "orders", "store_settings"].forEach((n) => {
    try { app.delete(app.findCollectionByNameOrId(n)); } catch (_) { /* sudah tidak ada */ }
  });
});
