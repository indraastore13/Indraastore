/// <reference path="../pb_data/types.d.ts" />
// Email notifikasi + kode promo.
//  1) `mail_queue`  : antrean email keluar (dikirim oleh cron di pb_hooks/mail_queue.pb.js, dicoba ulang bila gagal)
//  2) `promo_codes` : kode promo yang dikelola admin
//  3) `orders`      : tiga field baru (promoCode, discount, checkoutId) untuk mencatat pemakaian promo
// Semua aturan API dikunci (hanya superuser); akses website selalu lewat route /ib.
// Aman dijalankan ulang: bagian yang sudah ada dilewati.
migrate((app) => {
  const has = (name) => { try { app.findCollectionByNameOrId(name); return true; } catch (_) { return false; } };

  // ---- 1) antrean email ----
  if (!has("mail_queue")) {
    app.save(new Collection({
      type: "base",
      name: "mail_queue",
      listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
      fields: [
        { type: "text", name: "rcpt", required: true, max: 200 },
        { type: "text", name: "subject", required: true, max: 300 },
        { type: "text", name: "html", max: 50000 },
        { type: "text", name: "body", max: 20000 },
        { type: "number", name: "attempts", onlyInt: true },
        { type: "number", name: "lockUntil" },
        { type: "text", name: "lastError", max: 500 },
        { type: "autodate", name: "created", onCreate: true, onUpdate: false },
      ],
      indexes: ["CREATE INDEX idx_mail_queue_created ON mail_queue (created)"],
    }));
  }

  // ---- 2) kode promo ----
  if (!has("promo_codes")) {
    app.save(new Collection({
      type: "base",
      name: "promo_codes",
      listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
      fields: [
        { type: "text", name: "code", required: true, max: 24 },
        { type: "select", name: "type", required: true, maxSelect: 1, values: ["percent", "fixed"] },
        { type: "number", name: "value", onlyInt: true },
        { type: "number", name: "maxDiscount", onlyInt: true },
        { type: "number", name: "minTotal", onlyInt: true },
        { type: "number", name: "quota", onlyInt: true },
        { type: "number", name: "perUser", onlyInt: true },
        { type: "number", name: "startsAt" },
        { type: "number", name: "expiresAt" },
        { type: "bool", name: "active" },
        { type: "text", name: "note", max: 200 },
        { type: "autodate", name: "created", onCreate: true, onUpdate: false },
      ],
      indexes: ["CREATE UNIQUE INDEX idx_promo_codes_code ON promo_codes (code)"],
    }));
  }

  // ---- 3) orders: catatan promo ----
  const orders = app.findCollectionByNameOrId("orders");
  let changed = false;
  if (!orders.fields.getByName("promoCode")) { orders.fields.add(new TextField({ name: "promoCode", max: 24 })); changed = true; }
  if (!orders.fields.getByName("discount")) { orders.fields.add(new NumberField({ name: "discount", onlyInt: true })); changed = true; }
  if (!orders.fields.getByName("checkoutId")) { orders.fields.add(new TextField({ name: "checkoutId", max: 32 })); changed = true; }
  if (changed) app.save(orders);
  try {
    app.db().newQuery("CREATE INDEX IF NOT EXISTS idx_orders_promo ON orders (promoCode)").execute();
  } catch (_) { /* indeks hanya mempercepat; tidak wajib */ }
}, (app) => {
  ["mail_queue", "promo_codes"].forEach((n) => {
    try { app.delete(app.findCollectionByNameOrId(n)); } catch (_) { /* sudah tidak ada */ }
  });
  try {
    const orders = app.findCollectionByNameOrId("orders");
    ["promoCode", "discount", "checkoutId"].forEach((n) => { const f = orders.fields.getByName(n); if (f) orders.fields.removeById(f.id); });
    app.save(orders);
  } catch (_) { /* abaikan */ }
});
