// Helper kode verifikasi email (OTP 6 digit) untuk daftar & lupa password.
// Dimuat dari DALAM handler dengan: const O = require(`${__hooks}/otp.js`)
//
// Aturan keamanan yang dijaga di sini:
//  - kode dibuat dengan RNG kriptografis (crypto/rand), hanya 6 digit tapi dibatasi ketat:
//      * berlaku 10 menit, SEKALI pakai
//      * maksimal 5 kali salah per kode (setelah itu kode hangus, harus minta baru)
//      * jeda 60 detik antar pengiriman, maksimal 5 pengiriman per jam per email
//      * batas global 60 email/jam supaya kuota Gmail tidak dihabiskan orang iseng
//  - yang disimpan di database hanya HASH kode (+ salt), bukan kodenya
//  - pembanding kode memakai perbandingan waktu-tetap ($security.equal)
//  - penghitung percobaan dinaikkan SEBELUM kode dibandingkan, di dalam satu transaksi
//    (transaksi PocketBase berjalan satu per satu, jadi tebakan paralel tidak bisa menyalip)

const CODE_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MAX_SENDS_PER_HOUR = 5;
const MAX_ATTEMPTS = 5;
const GLOBAL_MAX_PER_HOUR = 60;
const CODE_RE = /^\d{6}$/;
const BAD_CODE = "Kode salah atau sudah kedaluwarsa.";

function hashCode(salt, email, purpose, code) {
  return $security.sha256(salt + ":" + email + ":" + purpose + ":" + code);
}

// "ticket" = rahasia acak yang HANYA diterima browser yang mendaftar (disimpan sebagai hash).
// Verifikasi pendaftaran butuh kode email DAN ticket, jadi orang yang mendaftarkan email orang lain
// tidak bisa membajak akun saat pemilik email memasukkan kode.
function newTicket() {
  const t = $security.randomString(32);
  return { ticket: t, hash: $security.sha256(t) };
}

function hashTicket(ticket) {
  return $security.sha256(String(ticket || ""));
}

function findRow(app, email, purpose) {
  try {
    return app.findFirstRecordByFilter("email_codes", "email = {:email} && purpose = {:purpose}", { email: email, purpose: purpose });
  } catch (_) {
    return null;
  }
}

// Membuat kode baru (atau memperbarui baris yang ada). Mengembalikan:
//   { ok: true, code }  |  { ok: false, reason: "cooldown", wait: <detik> }  |  { ok: false, reason: "limit" | "busy" }
function issueCode(email, purpose, ticketHash) {
  const now = Date.now();
  const code = $security.randomStringWithAlphabet(6, "0123456789");
  const salt = $security.randomString(16);
  let result = { ok: false, reason: "busy" };

  $app.runInTransaction((tx) => {
    if (tx.countRecords("email_codes", $dbx.exp("lastSentAt > {:t}", { t: now - HOUR_MS })) >= GLOBAL_MAX_PER_HOUR) {
      result = { ok: false, reason: "busy" };
      return;
    }
    let row = findRow(tx, email, purpose);
    let sentCount = 0;
    let windowStart = now;
    if (row) {
      const since = now - row.getInt("lastSentAt");
      if (since < RESEND_COOLDOWN_MS) {
        result = { ok: false, reason: "cooldown", wait: Math.ceil((RESEND_COOLDOWN_MS - since) / 1000) };
        return;
      }
      windowStart = row.getInt("windowStart");
      sentCount = row.getInt("sentCount");
      if (now - windowStart >= HOUR_MS) { windowStart = now; sentCount = 0; }
      if (sentCount >= MAX_SENDS_PER_HOUR) {
        result = { ok: false, reason: "limit" };
        return;
      }
    } else {
      row = new Record(tx.findCollectionByNameOrId("email_codes"));
      row.set("email", email);
      row.set("purpose", purpose);
    }
    row.set("salt", salt);
    row.set("codeHash", hashCode(salt, email, purpose, code));
    row.set("ticketHash", ticketHash || "");
    row.set("expiresAt", now + CODE_TTL_MS);
    row.set("attempts", 0);
    row.set("lastSentAt", now);
    row.set("windowStart", windowStart);
    row.set("sentCount", sentCount + 1);
    tx.save(row);
    result = { ok: true, code: code };
  });
  return result;
}

// Dipanggil bila email gagal terkirim: kode yang tidak pernah sampai dihanguskan dan jeda direset,
// supaya pengguna bisa mencoba lagi tanpa menunggu.
function invalidate(email, purpose) {
  try {
    const row = findRow($app, email, purpose);
    if (!row) return;
    row.set("expiresAt", 0);
    row.set("lastSentAt", 0);
    $app.save(row);
  } catch (_) { /* tidak apa-apa */ }
}

function discard(email, purpose) {
  try {
    const row = findRow($app, email, purpose);
    if (row) $app.delete(row);
  } catch (_) { /* tidak apa-apa */ }
}

// Apakah ticket cocok dengan pendaftaran yang sedang menunggu verifikasi untuk email ini?
function ticketMatches(email, ticket) {
  const row = findRow($app, email, "verify");
  if (!row) return false;
  const h = row.getString("ticketHash");
  return !!h && $security.equal(h, hashTicket(ticket));
}

// Memeriksa kode. ticket = null untuk purpose yang tidak memakai ticket (reset password).
// Mengembalikan { ok: true } atau { ok: false, locked: <bool> }. Kode benar = baris dihapus (sekali pakai).
function verifyCode(email, purpose, code, ticket) {
  const now = Date.now();
  let result = { ok: false, locked: false };

  $app.runInTransaction((tx) => {
    const row = findRow(tx, email, purpose);
    if (!row) return;
    // Baris TIDAK dihapus saat kedaluwarsa / terkunci: ticket dan hitungan batas kirimnya tetap perlu ada
    // (supaya "kirim ulang" tetap bisa dan batas per jam tidak bisa dilewati dengan sengaja salah kode).
    if (now > row.getInt("expiresAt")) return;
    const attempts = row.getInt("attempts");
    if (attempts >= MAX_ATTEMPTS) { result = { ok: false, locked: true }; return; }

    // naikkan penghitung DULU, baru bandingkan
    row.set("attempts", attempts + 1);
    tx.save(row);

    const salt = row.getString("salt");
    const codeOk = $security.equal(row.getString("codeHash"), hashCode(salt, email, purpose, code));
    let ticketOk = true;
    if (ticket !== null) {
      const th = row.getString("ticketHash");
      ticketOk = !!th && $security.equal(th, hashTicket(ticket));
    }
    if (codeOk && ticketOk) {
      tx.delete(row); // sekali pakai
      result = { ok: true, locked: false };
      return;
    }
    if (attempts + 1 >= MAX_ATTEMPTS) result = { ok: false, locked: true };
  });
  return result;
}

// ---------- email ----------
function sendMail(to, subject, html, text) {
  const s = $app.settings();
  if (!s.smtp.enabled) throw new Error("SMTP belum diaktifkan di pengaturan PocketBase");
  const msg = new MailerMessage({
    from: { address: s.meta.senderAddress, name: s.meta.senderName },
    to: [{ address: to }],
    subject: subject,
    html: html,
    text: text,
  });
  $app.newMailClient().send(msg);
}

// Isi email hanya berisi kode (tidak ada data masukan pengguna), jadi tidak ada celah injeksi HTML/header.
function sendCodeEmail(to, purpose, code) {
  const isReset = purpose === "reset";
  const title = isReset ? "Atur ulang kata sandi" : "Verifikasi email";
  const lead = isReset
    ? "Kami menerima permintaan untuk mengatur ulang kata sandi akun Indraa Store Anda. Masukkan kode berikut di situs web:"
    : "Terima kasih sudah mendaftar di Indraa Store. Masukkan kode berikut di situs web untuk memverifikasi email Anda:";
  const warn = isReset
    ? "Jika Anda tidak merasa meminta ini, abaikan email ini; kata sandi Anda tidak berubah."
    : "Jika Anda tidak merasa mendaftar, abaikan email ini.";
  const html =
    '<div style="font-family:Arial,Helvetica,sans-serif;background:#f5f7fa;padding:24px">' +
    '<div style="max-width:440px;margin:0 auto;background:#ffffff;border-radius:14px;padding:28px;border:1px solid #e3e8ef">' +
    '<div style="font-size:20px;font-weight:700;color:#12283f;margin-bottom:4px">Indraa <span style="color:#c9a15c">Store</span></div>' +
    '<div style="font-size:15px;font-weight:600;color:#12283f;margin:14px 0 8px">' + title + "</div>" +
    '<p style="font-size:14px;line-height:1.6;color:#333;margin:0 0 18px">' + lead + "</p>" +
    '<div style="font-size:34px;font-weight:700;letter-spacing:10px;text-align:center;color:#12283f;background:#f5f7fa;border-radius:10px;padding:16px 0 16px 10px;margin-bottom:18px">' + code + "</div>" +
    '<p style="font-size:13px;line-height:1.6;color:#666;margin:0 0 8px">Kode berlaku 10 menit dan hanya dapat digunakan sekali. Jangan berikan kode ini kepada siapa pun, termasuk yang mengaku admin Indraa Store.</p>' +
    '<p style="font-size:13px;line-height:1.6;color:#666;margin:0">' + warn + "</p>" +
    "</div></div>";
  const text = title + " - Indraa Store\n\n" + lead + "\n\nKode: " + code + "\n\nBerlaku 10 menit, sekali pakai. Jangan berikan kode ini kepada siapa pun.\n" + warn;
  sendMail(to, "Kode " + (isReset ? "reset kata sandi" : "verifikasi") + " Indraa Store: " + code, html, text);
}

module.exports = {
  CODE_RE, BAD_CODE, CODE_TTL_MS, RESEND_COOLDOWN_MS,
  newTicket, hashTicket, ticketMatches,
  issueCode, verifyCode, invalidate, discard,
  sendMail, sendCodeEmail,
};
