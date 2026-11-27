// Notifikasi push (FCM). Dimuat dari DALAM handler dengan: const PN = require(`${__hooks}/push.js`)
// Pengiriman dikerjakan service kecil `fcm-sender-indraa` di VM (alamat 127.0.0.1:8788) yang memegang kunci
// service account Firebase; PocketBase hanya memanggilnya. Semua fungsi publik TIDAK PERNAH melempar galat:
// push gagal tidak boleh menggagalkan pesanan.
//
// Environment (di service pocketbase-joki):
//   INDRAA_FCM_SECRET  wajib, sama dengan SENDER_SECRET di fcm-sender-indraa (min. 32 karakter). Kosong = push mati.
//   INDRAA_FCM_URL     opsional, default http://127.0.0.1:8788/send

function env(name) { try { return $os.getenv(name) || ""; } catch (_) { return ""; } }
function secret() { return env("INDRAA_FCM_SECRET"); }
function sendUrl() { return env("INDRAA_FCM_URL") || "http://127.0.0.1:8788/send"; }
function ready() { return secret().length >= 32; }

function one(s, max) { return String(s === undefined || s === null ? "" : s).replace(/\s+/g, " ").trim().slice(0, max); }
// Nama layanan beserta jumlahnya bila lebih dari satu, mis. "Normal Raid 1X x3".
function svcLabel(o) { return o.service + (o.qty > 1 ? " x" + o.qty : ""); }

function rupiah(n) { return "Rp " + String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }

function tokensOf(app, uids) {
  const out = [];
  uids.forEach((uid) => {
    try {
      app.findRecordsByFilter("devices", "uid = {:u}", "-seen", 10, 0, { u: uid }).forEach((r) => out.push(r.getString("token")));
    } catch (_) { /* tidak ada perangkat */ }
  });
  return out;
}

function adminUids(app) {
  try { return app.findRecordsByFilter("users", "role = 'admin'", "", 20, 0).map((r) => r.id); } catch (_) { return []; }
}

// Kirim ke daftar token; token yang dilaporkan mati oleh FCM langsung dihapus.
function deliver(app, tokens, title, body, data) {
  if (!ready() || !tokens.length) return;
  try {
    const res = $http.send({
      url: sendUrl(),
      method: "POST",
      headers: { "Content-Type": "application/json", "x-sender-secret": secret() },
      body: JSON.stringify({ tokens: tokens, title: one(title, 100), body: one(body, 300), data: data || {} }),
      timeout: 8,
    });
    if (res.statusCode !== 200) {
      app.logger().error("push: fcm-sender membalas " + res.statusCode);
      return;
    }
    const results = (res.json && res.json.results) || [];
    results.forEach((r) => {
      if (r && r.dead && r.token) {
        try { app.delete(app.findFirstRecordByData("devices", "token", r.token)); } catch (_) { /* sudah hilang */ }
      }
    });
  } catch (x) {
    app.logger().error("push: gagal memanggil fcm-sender", "error", String(x));
  }
}

function toAdmins(app, title, body, data) {
  try { deliver(app, tokensOf(app, adminUids(app)), title, body, data); } catch (_) { /* abaikan */ }
}
function toUser(app, uid, title, body, data) {
  try { if (uid) deliver(app, tokensOf(app, [uid]), title, body, data); } catch (_) { /* abaikan */ }
}

// ---------- pesan siap pakai ----------
// orders = array hasil orderOut() dari satu checkout. TIDAK memuat data akun joki.
function orderCreated(app, buyerName, orders) {
  if (!orders || !orders.length) return;
  const total = orders.reduce((s, o) => s + (Number(o.price) || 0), 0);
  const first = orders[0];
  const title = orders.length === 1 ? "Pesanan baru · " + first.code : orders.length + " pesanan baru";
  const body = orders.length === 1
    ? one(buyerName, 32) + ": " + one(svcLabel(first), 80) + " · " + rupiah(total)
    : one(buyerName, 32) + " · " + orders.length + " layanan · " + rupiah(total);
  toAdmins(app, title, body, { type: "order_new", route: "/admin", code: first.code });
}

function orderCancelledByBuyer(app, buyerName, order) {
  toAdmins(app, "Pesanan dibatalkan · " + order.code, one(buyerName, 32) + " membatalkan " + one(svcLabel(order), 80), { type: "order_cancel", route: "/admin", code: order.code });
}

const STATUS_TITLE = { process: "Pesanan sedang diproses", done: "Pesanan selesai", cancel: "Pesanan dibatalkan", pending: "Pesanan menunggu" };
function orderStatus(app, uid, order, status) {
  toUser(app, uid, STATUS_TITLE[status] || "Status pesanan berubah", one(svcLabel(order), 80) + " (" + order.code + ")", { type: "order_status", route: "/pesanan", code: order.code, status: status });
}

function offerCreated(app, buyerName, offer) {
  toAdmins(app, "Pengajuan jual akun baru", one(buyerName, 32) + ": " + one(offer.nama, 80), { type: "offer_new", route: "/admin" });
}

function offerDecision(app, uid, offer, approved) {
  toUser(app, uid, approved ? "Pengajuan akun disetujui" : "Pengajuan akun ditolak", one(offer.nama, 80), { type: "offer_decision", route: "/jual-akun" });
}

module.exports = { ready, toAdmins, toUser, orderCreated, orderCancelledByBuyer, orderStatus, offerCreated, offerDecision };
