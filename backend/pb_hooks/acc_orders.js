// Pesanan untuk pembelian akun. Dimuat dari DALAM handler dengan: const A = require(`${__hooks}/acc_orders.js`)
//
// Alur: pembeli menekan "Beli" -> akun direservasi 15 menit DAN dibuatkan pesanan (status menunggu).
//   - Admin menandai pesanan "Diproses"/"Selesai"  -> akun otomatis berstatus terjual.
//   - Pesanan dibatalkan (pembeli/admin/otomatis)  -> akun dibuka lagi bila masih atas nama pembeli itu.
//   - Reservasi habis tanpa kelanjutan             -> pesanan menunggu dibatalkan otomatis (cron tiap menit).
//   - Akun diambil pembeli lain                    -> pesanan menunggu pembeli sebelumnya dibatalkan di transaksi yang sama.

const L = require(`${__hooks}/lib.js`);

function accountName(acc) {
  const n = acc.getString("nama") || acc.getString("title") || "Akun";
  return ("Akun: " + n).slice(0, 190);
}

// Mengembalikan { rec, created }. Bila pembeli sudah punya pesanan akun yang masih berjalan untuk akun ini, itu yang dipakai
// (menekan "Beli" dua kali tidak membuat pesanan ganda). Dipanggil di DALAM transaksi reservasi.
function ensureOrder(tx, acc, u) {
  const open = tx.findRecordsByFilter(
    "orders",
    "accountId = {:a} && uid = {:u} && (status = 'pending' || status = 'process')",
    "-created", 1, 0, { a: acc.id, u: u.id }
  );
  if (open.length) return { rec: open[0], created: false };

  const sr = L.settingsRecord(tx);
  const seq = sr.getInt("orderSeq") + 1;
  const rec = new Record(tx.findCollectionByNameOrId("orders"));
  rec.set("code", "BJK-" + (seq < 1000 ? ("00" + seq).slice(-3) : String(seq)));
  rec.set("user", u.getString("username"));
  rec.set("uid", u.id);
  rec.set("serviceId", 0);
  rec.set("qty", 1);
  rec.set("service", accountName(acc));
  rec.set("price", acc.getInt("harga"));
  rec.set("discount", 0);
  rec.set("promoCode", "");
  rec.set("checkoutId", $security.randomString(12));
  rec.set("status", "pending");
  rec.set("date", L.todayWib());
  rec.set("ingame", u.getString("ingame") || u.getString("username"));
  rec.set("note", "Reservasi akun (berlaku 15 menit)");
  rec.set("accountId", acc.id);
  tx.save(rec);
  sr.set("orderSeq", seq);
  tx.save(sr);
  return { rec: rec, created: true };
}

// Pesanan menunggu milik pembeli LAIN untuk akun ini dibatalkan (dipanggil saat akun berpindah tangan).
function cancelOthers(tx, accId, keepUid) {
  const rows = tx.findRecordsByFilter(
    "orders", "accountId = {:a} && status = 'pending' && uid != {:u}", "created", 50, 0, { a: accId, u: keepUid }
  );
  rows.forEach((r) => {
    r.set("status", "cancel");
    r.set("note", "Reservasi habis dan akun diambil pembeli lain.");
    tx.save(r);
  });
}

function release(app, acc) {
  acc.set("status", "tersedia");
  acc.set("reservedBy", "");
  acc.set("reservedAt", 0);
  app.save(acc);
}

// Dipanggil setiap pesanan berubah (hook onRecordAfterUpdateSuccess). Menyelaraskan status akun dengan pesanannya.
function syncAccount(app, order) {
  const accId = order.getString("accountId");
  if (!accId) return;
  let acc;
  try { acc = app.findRecordById("accounts", accId); } catch (_) { return; }
  const status = order.getString("status");
  const uid = order.getString("uid");
  const cur = acc.getString("status") || "tersedia";
  const mine = acc.getString("reservedBy") === uid;

  if (status === "process" || status === "done") {
    if (cur === "terjual") return;
    if (cur === "reserved" && !mine) return; // sedang dipegang pembeli lain: jangan ditimpa, admin menangani manual
    acc.set("status", "terjual");
    acc.set("reservedBy", uid);
    app.save(acc);
  } else if (status === "cancel") {
    if ((cur === "reserved" || cur === "terjual") && mine) release(app, acc);
  }
}

// Cron: pesanan akun yang masih menunggu, tetapi reservasinya sudah tidak berlaku, dibatalkan.
// Akun berstatus terjual dibiarkan (kemungkinan admin sudah menjualnya ke pembeli ini dan tinggal menandai pesanan).
function expireStale(app) {
  const rows = app.findRecordsByFilter("orders", "accountId != '' && status = 'pending'", "created", 200, 0);
  const now = Date.now();
  rows.forEach((o) => {
    let acc = null;
    try { acc = app.findRecordById("accounts", o.getString("accountId")); } catch (_) { acc = null; }
    let keep = false;
    if (acc) {
      const st = acc.getString("status") || "tersedia";
      const at = acc.getInt("reservedAt");
      const mine = acc.getString("reservedBy") === o.getString("uid");
      if (st === "terjual") keep = true;
      else if (st === "reserved" && mine && !!at && now - at <= L.RESERVE_MS) keep = true;
    }
    if (keep) return;
    try {
      o.set("status", "cancel");
      o.set("note", "Reservasi 15 menit habis, pesanan dibatalkan otomatis.");
      app.save(o); // hook syncAccount membuka kembali akunnya
    } catch (x) { app.logger().error("batalkan pesanan akun kedaluwarsa gagal", "error", String(x)); }
  });
}

module.exports = { ensureOrder, cancelOthers, syncAccount, expireStale };
