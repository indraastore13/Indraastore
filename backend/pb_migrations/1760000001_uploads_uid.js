/// <reference path="../pb_data/types.d.ts" />
// Menambah field `uid` di koleksi `uploads` supaya unggahan pengguna biasa (foto testimoni) bisa dibatasi per pengguna.
// Aman dijalankan ulang: tidak melakukan apa-apa jika field sudah ada.
migrate((app) => {
  const col = app.findCollectionByNameOrId("uploads");
  if (col.fields.getByName("uid")) return;
  col.fields.add(new TextField({ name: "uid", max: 32 }));
  app.save(col);
}, (app) => {
  const col = app.findCollectionByNameOrId("uploads");
  col.fields.removeByName("uid");
  app.save(col);
});
