// Email notifikasi (pesanan & pengajuan jual akun). Dimuat dari DALAM handler: const M = require(`${__hooks}/mailer.js`)
//
// Email tidak dikirim langsung saat pembeli/admin menekan tombol (SMTP bisa lambat atau gagal). Setiap email dimasukkan ke
// antrean `mail_queue`; cron di mail_queue.pb.js mengirimnya tiap menit dan mencoba ulang sampai MAX_ATTEMPTS kali.
// Semua teks dari pengguna (username, catatan admin, judul akun) di-escape sebelum masuk HTML, dan baris baru dibuang dari subjek.

const MAX_ATTEMPTS = 3;
const MAX_QUEUE = 500;
const SITE_DEFAULT = "https://www.indraastore.my.id";

function esc(s) {
  return String(s === undefined || s === null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function oneLine(s, max) {
  return String(s === undefined || s === null ? "" : s).replace(/[\r\n\t]+/g, " ").trim().slice(0, max || 200);
}

// Nama layanan beserta jumlahnya bila lebih dari satu, mis. "Normal Raid 1X x3".
function svcLabel(o) { return o.service + (o.qty > 1 ? " x" + o.qty : ""); }

function rupiah(n) {
  return "Rp " + String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function siteUrl() {
  let base = "";
  try { base = $os.getenv("SITE_URL") || ""; } catch (_) { base = ""; }
  base = String(base || SITE_DEFAULT).replace(/\/+$/, "");
  return /^https?:\/\//i.test(base) ? base : SITE_DEFAULT;
}

// Kerangka email yang sama dengan email kode verifikasi (otp.js).
function layout(title, paragraphsHtml, blocksHtml, ctaLabel, ctaPath) {
  const cta = ctaLabel
    ? '<p style="margin:20px 0 0"><a href="' + siteUrl() + ctaPath + '" style="display:inline-block;background:#12283f;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:11px 20px;border-radius:9px">' + esc(ctaLabel) + "</a></p>"
    : "";
  return (
    '<div style="font-family:Arial,Helvetica,sans-serif;background:#f5f7fa;padding:24px">' +
    '<div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:14px;padding:28px;border:1px solid #e3e8ef">' +
    '<div style="font-size:20px;font-weight:700;color:#12283f;margin-bottom:4px">Indraa <span style="color:#c9a15c">Store</span></div>' +
    '<div style="font-size:16px;font-weight:600;color:#12283f;margin:14px 0 10px">' + esc(title) + "</div>" +
    paragraphsHtml + (blocksHtml || "") + cta +
    '<p style="font-size:12px;line-height:1.6;color:#8a94a3;margin:22px 0 0;border-top:1px solid #e3e8ef;padding-top:14px">Email ini dikirim otomatis karena Anda memiliki akun di Indraa Store. Admin tidak pernah meminta kata sandi atau kode verifikasi Anda.</p>' +
    "</div></div>"
  );
}

const P = (t) => '<p style="font-size:14px;line-height:1.6;color:#333;margin:0 0 12px">' + t + "</p>";

function linesTable(rows) {
  // rows: [[label, value], ...] (sudah di-escape oleh pemanggil)
  return '<table style="width:100%;border-collapse:collapse;margin:6px 0 14px;font-size:13px;color:#333">' +
    rows.map((r) => '<tr><td style="padding:7px 0;border-bottom:1px solid #eef1f5">' + r[0] + '</td><td style="padding:7px 0;border-bottom:1px solid #eef1f5;text-align:right;white-space:nowrap">' + r[1] + "</td></tr>").join("") +
    "</table>";
}

// ---------- antrean ----------
// Mengembalikan true bila masuk antrean. Tidak pernah melempar galat: gagal kirim email tidak boleh menggagalkan pesanan.
function enqueue(app, to, subject, html, text) {
  try {
    const addr = oneLine(to, 200);
    if (!addr) return false;
    if (app.countRecords("mail_queue") >= MAX_QUEUE) {
      app.logger().warn("antrean email penuh, email dibuang", "to", addr);
      return false;
    }
    const rec = new Record(app.findCollectionByNameOrId("mail_queue"));
    rec.set("rcpt", addr);
    rec.set("subject", oneLine(subject, 300));
    rec.set("html", String(html || "").slice(0, 49000));
    rec.set("body", String(text || "").slice(0, 19000));
    rec.set("attempts", 0);
    rec.set("lockUntil", 0);
    rec.set("lastError", "");
    app.save(rec);
    return true;
  } catch (x) {
    try { app.logger().error("gagal memasukkan email ke antrean", "error", String(x)); } catch (_) { /* abaikan */ }
    return false;
  }
}

// Alamat email pemilik uid, atau "" bila akun tidak ada / belum terverifikasi.
function emailOf(app, uid) {
  if (!uid) return "";
  try {
    const u = app.findRecordById("users", uid);
    return u.verified() ? u.email() : "";
  } catch (_) { return ""; }
}

// ---------- isi email ----------
function buildOrderCreated(username, orders) {
  const codes = orders.map((o) => o.code).join(", ");
  const total = orders.reduce((s, o) => s + o.price, 0);
  const discount = orders.reduce((s, o) => s + (o.discount || 0), 0);
  const promo = orders.length && orders[0].promoCode ? orders[0].promoCode : "";
  const isAcc = orders.length > 0 && orders.every((o) => !!o.accountId);
  const rows = orders.map((o) => [esc(svcLabel(o)) + '<br><span style="color:#8a94a3;font-size:12px">' + esc(o.code) + "</span>", esc(rupiah(o.price))]);
  if (discount > 0) rows.push(['<span style="color:#1d7a46">Hemat' + (promo ? " (" + esc(promo) + ")" : "") + "</span>", '<span style="color:#1d7a46">-' + esc(rupiah(discount)) + "</span>"]);
  rows.push(["<strong>Total</strong>", "<strong>" + esc(rupiah(total)) + "</strong>"]);
  const html = layout(
    "Pesanan diterima",
    P(isAcc
      ? "Halo " + esc(username) + ", akun yang Anda pilih sudah ditahan atas nama Anda selama 15 menit. Lanjutkan konfirmasi dan pembayaran lewat WhatsApp resmi toko. Bila tidak ada kelanjutan dalam 15 menit, pesanan dibatalkan otomatis dan akunnya dibuka lagi untuk pembeli lain."
      : "Halo " + esc(username) + ", pesanan Anda sudah kami terima dan menunggu konfirmasi admin. Selesaikan konfirmasi lewat email Indraastore70@gmail.com bila belum, lalu pantau statusnya di halaman Pesanan."),
    linesTable(rows),
    "Lihat pesanan", "/pesanan"
  );
  const text = "Pesanan diterima - Indraa Store\n\nHalo " + oneLine(username, 64) + (isAcc ? ", akun yang Anda pilih ditahan 15 menit. Lanjutkan lewat WhatsApp resmi toko." : ", pesanan Anda menunggu konfirmasi admin.") + "\n\n" +
    orders.map((o) => "- " + svcLabel(o) + " (" + o.code + "): " + rupiah(o.price)).join("\n") +
    (discount > 0 ? "\nHemat" + (promo ? " (" + promo + ")" : "") + ": -" + rupiah(discount) : "") +
    "\nTotal: " + rupiah(total) + "\n\nPantau status: " + siteUrl() + "/pesanan";
  return { subject: "Pesanan diterima: " + codes, html: html, text: text };
}

// Kalimat pembuka khusus pesanan pembelian akun (order.accountId terisi); selain itu memakai STATUS_COPY.
const ACC_LEAD = {
  process: "Pembayaran Anda sudah dikonfirmasi dan admin sedang menyiapkan akun yang Anda beli.",
  done: "Akun yang Anda beli sudah diserahkan. Terima kasih sudah berbelanja di Indraa Store.",
  cancel: "Pesanan akun Anda dibatalkan, baik karena reservasi 15 menit habis atau dibatalkan admin. Bila Anda masih ingin membelinya, buka menu Akun dan pilih akunnya lagi.",
};
const STATUS_COPY = {
  process: { title: "Pesanan sedang diproses", lead: "Admin sudah mulai mengerjakan pesanan Anda." },
  done: { title: "Pesanan selesai", lead: "Pesanan Anda sudah selesai dikerjakan. Terima kasih sudah memilih Indraa Store." },
  cancel: { title: "Pesanan dibatalkan", lead: "Pesanan Anda dibatalkan oleh admin. Bila ini tidak sesuai, hubungi admin lewat email Indraastore70@gmail.com." },
};

function buildOrderStatus(username, order, status) {
  const c = STATUS_COPY[status];
  if (!c) return null;
  const lead = order.accountId && ACC_LEAD[status] ? ACC_LEAD[status] : c.lead;
  const extra = status === "done" ? P("Apabila puas dengan layanannya, Anda dapat menuliskan testimoni di situs web. Ulasan Anda membantu pembeli lain.") : "";
  const html = layout(
    c.title,
    P("Halo " + esc(username) + ", " + esc(lead)),
    linesTable([[esc(svcLabel(order)) + '<br><span style="color:#8a94a3;font-size:12px">' + esc(order.code) + "</span>", esc(rupiah(order.price))]]) + extra,
    status === "done" ? "Tulis testimoni" : "Lihat pesanan", status === "done" ? "/testimoni" : "/pesanan"
  );
  const text = c.title + " - Indraa Store\n\nHalo " + oneLine(username, 64) + ", " + lead + "\n\n" + svcLabel(order) + " (" + order.code + "): " + rupiah(order.price) + "\n\n" + siteUrl() + "/pesanan";
  return { subject: c.title + ": " + order.code, html: html, text: text };
}

function buildOfferDecision(username, offer, approved) {
  const title = approved ? "Pengajuan akun disetujui" : "Pengajuan akun ditolak";
  const note = oneLine(offer.adminNote, 500);
  const lead = approved
    ? "Akun \"" + esc(offer.nama) + "\" sudah disetujui dan tayang di halaman Akun dengan harga jual " + esc(rupiah(offer.harga)) + ". Admin akan menghubungi Anda lewat WhatsApp untuk langkah berikutnya."
    : "Pengajuan akun \"" + esc(offer.nama) + "\" belum dapat kami terima saat ini.";
  const html = layout(
    title,
    P("Halo " + esc(username) + ", " + lead) + (note ? P("<strong>Catatan admin:</strong> " + esc(note)) : ""),
    "",
    approved ? "Lihat halaman Akun" : "Ajukan akun lain", approved ? "/akun" : "/jual-akun"
  );
  const text = title + " - Indraa Store\n\nHalo " + oneLine(username, 64) + ", " +
    (approved ? "akun \"" + offer.nama + "\" disetujui dan tayang dengan harga " + rupiah(offer.harga) + ". Admin akan menghubungi Anda lewat WhatsApp." : "pengajuan akun \"" + offer.nama + "\" belum dapat kami terima.") +
    (note ? "\n\nCatatan admin: " + note : "");
  return { subject: title + ": " + oneLine(offer.nama, 80), html: html, text: text };
}

// ---------- pintasan untuk route ----------
// orders = array {code, service, price, discount, promoCode}; uid = pemilik pesanan.
function notifyOrdersCreated(app, uid, username, orders) {
  const to = emailOf(app, uid);
  if (!to || !orders.length) return;
  const m = buildOrderCreated(username, orders);
  enqueue(app, to, m.subject, m.html, m.text);
}

function notifyOrderStatus(app, uid, username, order, status) {
  const to = emailOf(app, uid);
  if (!to) return;
  const m = buildOrderStatus(username, order, status);
  if (m) enqueue(app, to, m.subject, m.html, m.text);
}

// ---------- email untuk admin toko ----------
// Tujuan: environment INDRAA_NOTIFY_EMAIL bila diisi, selain itu email resmi toko. TIDAK PERNAH memuat password atau backup code.
const ADMIN_NOTIFY_DEFAULT = "Indraastore70@gmail.com";
function adminTo() {
  let v = "";
  try { v = $os.getenv("INDRAA_NOTIFY_EMAIL") || ""; } catch (_) { v = ""; }
  return oneLine(v, 200) || ADMIN_NOTIFY_DEFAULT;
}

function buildAdminNewOrder(buyer, orders, hasCreds) {
  const total = orders.reduce((s, o) => s + (Number(o.price) || 0), 0);
  const discount = orders.reduce((s, o) => s + (Number(o.discount) || 0), 0);
  const codes = orders.map((o) => o.code).join(", ");
  const rows = orders.map((o) => [esc(svcLabel(o)) + '<br><span style="color:#8a94a3;font-size:12px">' + esc(o.code) + "</span>", esc(rupiah(o.price))]);
  if (discount > 0) rows.push(["Hemat" + (orders[0].promoCode ? " (" + esc(orders[0].promoCode) + ")" : ""), "-" + esc(rupiah(discount))]);
  rows.push(["<strong>Total</strong>", "<strong>" + esc(rupiah(total)) + "</strong>"]);
  const note = oneLine(orders[0].note, 300);
  const info = [
    ["Pembeli", esc(oneLine(buyer.username, 64)) + (buyer.email ? " · " + esc(oneLine(buyer.email, 120)) : "")],
    ["Username Roblox", esc(oneLine(orders[0].ingame, 40))],
  ];
  if (note) info.push(["Catatan", esc(note)]);
  info.push(["Data akun joki", hasCreds ? "Sudah diisi (dibuka lewat panel admin)" : "Tidak diperlukan"]);
  const html = layout("Ada pesanan baru", P("Pesanan baru menunggu konfirmasi."), linesTable(rows) + linesTable(info), "Buka panel admin", "/admin");
  const text = "Ada pesanan baru - Indraa Store\n\n" + orders.map((o) => "- " + svcLabel(o) + " (" + o.code + "): " + rupiah(o.price)).join("\n") +
    "\nTotal: " + rupiah(total) + "\nPembeli: " + oneLine(buyer.username, 64) + (buyer.email ? " (" + oneLine(buyer.email, 120) + ")" : "") +
    "\nUsername Roblox: " + oneLine(orders[0].ingame, 40) + "\nData akun joki: " + (hasCreds ? "sudah diisi" : "tidak diperlukan") + "\n\nPanel admin: " + siteUrl() + "/admin";
  return { subject: "Pesanan baru " + codes + " · " + rupiah(total), html: html, text: text };
}

function buildAdminCancel(buyer, order) {
  const html = layout("Pesanan dibatalkan pembeli", P(esc(oneLine(buyer.username, 64)) + " membatalkan pesanannya."),
    linesTable([[esc(svcLabel(order)) + '<br><span style="color:#8a94a3;font-size:12px">' + esc(order.code) + "</span>", esc(rupiah(order.price))]]), "Buka panel admin", "/admin");
  const text = "Pesanan dibatalkan pembeli - Indraa Store\n\n" + oneLine(buyer.username, 64) + " membatalkan " + svcLabel(order) + " (" + order.code + "): " + rupiah(order.price) + "\n\nPanel admin: " + siteUrl() + "/admin";
  return { subject: "Pesanan dibatalkan: " + order.code, html: html, text: text };
}

function notifyAdminOrdersCreated(app, buyer, orders, hasCreds) {
  if (!orders.length) return;
  const m = buildAdminNewOrder(buyer, orders, hasCreds);
  enqueue(app, adminTo(), m.subject, m.html, m.text);
}

function notifyAdminOrderCancelled(app, buyer, order) {
  const m = buildAdminCancel(buyer, order);
  enqueue(app, adminTo(), m.subject, m.html, m.text);
}

function notifyOfferDecision(app, uid, username, offer, approved) {
  const to = emailOf(app, uid);
  if (!to) return;
  const m = buildOfferDecision(username, offer, approved);
  enqueue(app, to, m.subject, m.html, m.text);
}

module.exports = {
  MAX_ATTEMPTS, esc, oneLine, rupiah, enqueue, emailOf,
  buildOrderCreated, buildOrderStatus, buildOfferDecision,
  notifyOrdersCreated, notifyOrderStatus, notifyOfferDecision,
  buildAdminNewOrder, buildAdminCancel, notifyAdminOrdersCreated, notifyAdminOrderCancelled,
};
