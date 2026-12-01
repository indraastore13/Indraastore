// Pembatas laju per kunci, disimpan di koleksi `rate_limits`. Dimuat dari DALAM handler dengan:
//   const RL = require(`${__hooks}/ratelimit.js`)
//   if (!RL.hit($app, "promo:" + u.id, 30, 10 * 60 * 1000)) return L.err(e, 429, "...");
//
// Aturan:
//  - hit() mencatat SATU percobaan dan mengembalikan true bila masih di bawah batas (max percobaan per jendela waktu).
//  - Penghitung dinaikkan di dalam transaksi, jadi permintaan paralel tidak bisa menyalip batas.
//  - Bila database bermasalah, hit() mengembalikan true (gagal terbuka): gangguan pencatat tidak boleh mengunci toko.
//    Kegagalan tercatat di log server.
//  - Kunci memuat id pengguna (bukan email atau IP), jadi tidak menyimpan data pribadi.
//  - Baris yang jendelanya sudah lewat sehari dihapus oleh cron `indraaRateCleanup` (ratelimit.pb.js).

const DAY_MS = 24 * 60 * 60 * 1000;

function find(app, key) {
  try { return app.findFirstRecordByFilter("rate_limits", "key = {:k}", { k: key }); } catch (_) { return null; }
}

function hit(app, key, max, windowMs) {
  let allowed = true;
  try {
    $app.runInTransaction((tx) => {
      const now = Date.now();
      let row = find(tx, key);
      if (!row) {
        row = new Record(tx.findCollectionByNameOrId("rate_limits"));
        row.set("key", String(key).slice(0, 120));
        row.set("count", 0);
        row.set("windowStart", now);
      } else if (now - row.getInt("windowStart") >= windowMs) {
        row.set("count", 0);
        row.set("windowStart", now);
      }
      const n = row.getInt("count") + 1;
      row.set("count", n);
      tx.save(row);
      allowed = n <= max;
    });
  } catch (x) {
    try { $app.logger().error("pembatas laju gagal", "key", String(key).split(":")[0], "error", String(x)); } catch (_) { /* abaikan */ }
    return true;
  }
  return allowed;
}

module.exports = { hit, DAY_MS };
