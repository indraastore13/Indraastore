// Batas gagal-login PER AKUN (email). Melengkapi rate limit per IP: penebakan password dari banyak IP
// tetap berhenti di sini. Dimuat dari DALAM handler dengan: const LK = require(`${__hooks}/loginlock.js`)
//
// Aturan: 5 kali salah dalam 15 menit -> email itu dikunci 15 menit.
//  - Selama dikunci, SEMUA percobaan ditolak (termasuk yang password-nya benar), supaya tebakan tidak
//    bisa dilanjutkan diam-diam. Balasan sama untuk email yang ada maupun tidak (tidak membocorkan akun).
//  - Login sukses atau reset password berhasil = penghitung dihapus.
//  - Baris disimpan di email_codes (purpose "login"). Kolom dipakai begini:
//      attempts = jumlah gagal di jendela ini, windowStart = awal jendela,
//      expiresAt = akhir jendela (atau akhir kunci bila dikunci). lastSentAt SELALU 0 supaya
//      tidak ikut terhitung di batas global pengiriman email. Pembersihan memakai cron indraaCodesCleanup.
const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;
const MSG = "Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit, atau gunakan Lupa kata sandi.";

function findRow(app, email) {
  try {
    return app.findFirstRecordByFilter("email_codes", "email = {:email} && purpose = 'login'", { email: email });
  } catch (_) {
    return null;
  }
}

function isLocked(email) {
  const row = findRow($app, email);
  return !!row && row.getInt("attempts") >= MAX_FAILS && Date.now() < row.getInt("expiresAt");
}

// Mencatat satu kegagalan (atomik, dalam transaksi). Mengembalikan true bila akun SEKARANG terkunci.
function recordFailure(email) {
  const now = Date.now();
  let locked = false;
  try {
    $app.runInTransaction((tx) => {
      let row = findRow(tx, email);
      let attempts = 0;
      let ws = now;
      if (row) {
        attempts = row.getInt("attempts");
        ws = row.getInt("windowStart");
        if (now - ws >= WINDOW_MS) { attempts = 0; ws = now; }
      } else {
        row = new Record(tx.findCollectionByNameOrId("email_codes"));
        row.set("email", email);
        row.set("purpose", "login");
        row.set("lastSentAt", 0);
      }
      attempts++;
      locked = attempts >= MAX_FAILS;
      row.set("attempts", attempts);
      row.set("windowStart", ws);
      row.set("expiresAt", locked ? now + LOCK_MS : ws + WINDOW_MS);
      tx.save(row);
    });
  } catch (x) {
    $app.logger().error("catat gagal login gagal", "error", String(x));
  }
  return locked;
}

function clear(email) {
  try {
    const row = findRow($app, email);
    if (row) $app.delete(row);
  } catch (_) { /* tidak apa-apa */ }
}

module.exports = { MSG, isLocked, recordFailure, clear };
