/// <reference path="../pb_data/types.d.ts" />
// Pembersihan penghitung pembatas laju yang jendelanya sudah lewat lebih dari sehari (supaya tabel tidak membengkak).
cronAdd("indraaRateCleanup", "41 3 * * *", () => {
  const RL = require(`${__hooks}/ratelimit.js`);
  try {
    $app.db().newQuery("DELETE FROM rate_limits WHERE windowStart < {:t}").bind({ t: Date.now() - RL.DAY_MS }).execute();
  } catch (x) {
    $app.logger().warn("pembersihan pembatas laju gagal", "error", String(x));
  }
});
