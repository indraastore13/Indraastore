/// <reference path="../pb_data/types.d.ts" />
// Pesanan untuk pembelian AKUN (menu Akun): field `accountId` pada `orders` menunjuk akun yang direservasi.
// Kosong = pesanan layanan biasa. Pesanan akun memakai serviceId 0, qty 1, dan harga akun saat reservasi.
// Aman dijalankan ulang: bagian yang sudah ada dilewati.
migrate((app) => {
  const orders = app.findCollectionByNameOrId("orders");
  if (!orders.fields.getByName("accountId")) {
    orders.fields.add(new TextField({ name: "accountId", max: 32 }));
    app.save(orders);
  }
  try {
    app.db().newQuery("CREATE INDEX IF NOT EXISTS idx_orders_account ON orders (accountId)").execute();
  } catch (_) { /* indeks hanya mempercepat; tidak wajib */ }
}, (app) => {
  try {
    const orders = app.findCollectionByNameOrId("orders");
    const f = orders.fields.getByName("accountId");
    if (f) { orders.fields.removeById(f.id); app.save(orders); }
  } catch (_) { /* abaikan */ }
});
