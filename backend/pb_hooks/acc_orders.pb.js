/// <reference path="../pb_data/types.d.ts" />
// Pesanan akun: sinkron status akun saat pesanan berubah, dan pembatalan otomatis reservasi yang habis.
// Handler berjalan di runtime terpisah, jadi helper dimuat lewat require() DI DALAM handler.

onRecordAfterUpdateSuccess((e) => {
  try { require(`${__hooks}/acc_orders.js`).syncAccount(e.app, e.record); }
  catch (x) { $app.logger().error("sinkron akun dari pesanan gagal", "error", String(x)); }
  e.next();
}, "orders");

cronAdd("indraa-account-orders", "* * * * *", () => {
  try { require(`${__hooks}/acc_orders.js`).expireStale($app); }
  catch (x) { $app.logger().error("cron pesanan akun gagal", "error", String(x)); }
});
