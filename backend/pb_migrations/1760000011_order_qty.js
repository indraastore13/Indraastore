/// <reference path="../pb_data/types.d.ts" />
// Jumlah per baris pesanan (field `qty`). Pesanan lama tidak punya nilai ini dan dianggap 1.
// `price` di pesanan tetap berarti total yang dibayar untuk baris itu (harga satuan x jumlah, setelah promo).
// Batas jumlah dijaga di pb_hooks/promo.js (bukan di field) supaya pesanan lama yang kosong tetap bisa disimpan ulang.
// Aman dijalankan ulang: bagian yang sudah ada dilewati.
migrate((app) => {
  const orders = app.findCollectionByNameOrId("orders");
  if (!orders.fields.getByName("qty")) {
    orders.fields.add(new NumberField({ name: "qty", onlyInt: true }));
    app.save(orders);
  }
}, (app) => {
  try {
    const orders = app.findCollectionByNameOrId("orders");
    const f = orders.fields.getByName("qty");
    if (f) { orders.fields.removeById(f.id); app.save(orders); }
  } catch (_) { /* abaikan */ }
});
