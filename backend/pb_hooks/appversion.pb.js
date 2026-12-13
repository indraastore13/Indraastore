/// <reference path="../pb_data/types.d.ts" />
// Pemberitahuan update aplikasi Android. Aplikasi bertanya ke GET /ib/app/version?v=<versionName> saat dibuka;
// jawabannya sudah berisi putusan (update / force), jadi aplikasi tidak perlu membandingkan versi sendiri.
// Data rilis diambil dari GitHub Releases oleh cron di bawah (bukan saat pengguna bertanya), lalu disimpan di koleksi `app_release`.
// Handler berjalan di runtime terpisah, jadi semua helper dimuat lewat require() DI DALAM handler.

routerAdd("GET", "/ib/app/version", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const AV = require(`${__hooks}/appversion.js`);
  L.noStore(e);
  let out;
  try {
    out = AV.view($app, L.str(e.request.url.query().get("v"), 20));
  } catch (x) {
    $app.logger().error("appversion: gagal membaca info rilis", "error", String(x));
    out = { latest: "", url: "", notes: "", published: "", size: 0, sha256: "", update: false, force: false }; // gagal terbuka: aplikasi tetap jalan
  }
  return e.json(200, out);
});

// Cek GitHub tiap 10 menit (60 permintaan/jam per IP adalah batas GitHub tanpa token; ini hanya 6). Bisa dijalankan manual
// dari dashboard PocketBase: Settings > Crons > indraaAppRelease > Run.
cronAdd("indraaAppRelease", "*/10 * * * *", () => {
  const AV = require(`${__hooks}/appversion.js`);
  const r = AV.refresh($app);
  if (r.ok) $app.logger().info("appversion: rilis terbaru " + r.latest + (r.url ? "" : " (tanpa file APK)"));
});
