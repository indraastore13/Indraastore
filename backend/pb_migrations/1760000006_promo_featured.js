/// <reference path="../pb_data/types.d.ts" />
// Kolom `featured` pada promo_codes: hanya kode yang dicentang "Tampilkan di beranda" yang boleh muncul sebagai banner publik.
// Aman dijalankan ulang: tidak melakukan apa-apa jika kolom sudah ada.
migrate((app) => {
  const col = app.findCollectionByNameOrId("promo_codes");
  if (col.fields.getByName("featured")) return;
  col.fields.add(new BoolField({ name: "featured" }));
  app.save(col);
}, (app) => {
  try {
    const col = app.findCollectionByNameOrId("promo_codes");
    const f = col.fields.getByName("featured");
    if (f) { col.fields.removeById(f.id); app.save(col); }
  } catch (_) { /* sudah tidak ada */ }
});
