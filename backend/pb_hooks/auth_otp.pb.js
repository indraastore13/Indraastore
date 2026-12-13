/// <reference path="../pb_data/types.d.ts" />
// Verifikasi email (kode 6 digit) & reset password lewat kode email.
// Aturan keamanan kode ada di otp.js. Handler berjalan di runtime terpisah: helper dimuat lewat require() di dalam handler.

// ---------- verifikasi email setelah daftar ----------
// Body: { email, code, ticket }. Kode benar -> akun ditandai terverifikasi dan sesi (token) diberikan.
routerAdd("POST", "/ib/auth/verify-email", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const O = require(`${__hooks}/otp.js`);
  const b = L.body(e);
  const email = L.str(b.email, 200).toLowerCase();
  const code = L.str(b.code, 12);
  const ticket = L.str(b.ticket, 64);
  if (!L.EMAIL_RE.test(email) || !O.CODE_RE.test(code) || !ticket) return L.err(e, 400, O.BAD_CODE);

  const r = O.verifyCode(email, "verify", code, ticket);
  if (!r.ok) return L.err(e, 400, r.locked ? "Terlalu banyak percobaan salah. Minta kode baru." : O.BAD_CODE);

  let rec;
  try { rec = $app.findAuthRecordByEmail("users", email); } catch (_) { return L.err(e, 400, O.BAD_CODE); }
  try {
    rec.setVerified(true);
    $app.save(rec);
  } catch (x) {
    $app.logger().error("verifikasi email gagal disimpan", "error", String(x));
    return L.err(e, 500, "Verifikasi gagal. Coba lagi.");
  }
  if (rec.getBool("blocked")) return e.json(403, { error: "Akun Anda diblokir. Hubungi admin toko lewat email atau WhatsApp jika ini keliru.", blocked: true });
  L.noStore(e);
  return e.json(200, L.sessionOut(rec));
});

// ---------- kirim ulang kode verifikasi ----------
// Body: { email, ticket }. Hanya browser yang tadi mendaftar (pemegang ticket) yang boleh meminta kode baru.
routerAdd("POST", "/ib/auth/resend-code", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const O = require(`${__hooks}/otp.js`);
  const b = L.body(e);
  const email = L.str(b.email, 200).toLowerCase();
  const ticket = L.str(b.ticket, 64);
  if (!L.EMAIL_RE.test(email) || !ticket) return L.err(e, 400, "Sesi pendaftaran tidak valid. Silakan daftar ulang.");
  if (!O.ticketMatches(email, ticket)) return L.err(e, 400, "Sesi pendaftaran tidak valid. Silakan daftar ulang.");

  const issued = O.issueCode(email, "verify", O.hashTicket(ticket));
  if (!issued.ok) {
    if (issued.reason === "cooldown") return e.json(429, { error: "Tunggu " + issued.wait + " detik sebelum meminta kode lagi.", wait: issued.wait });
    if (issued.reason === "limit") return L.err(e, 429, "Terlalu sering meminta kode. Coba lagi dalam 1 jam.");
    return L.err(e, 503, "Layanan sedang sibuk. Coba lagi beberapa menit lagi.");
  }
  try {
    O.sendCodeEmail(email, "verify", issued.code);
  } catch (x) {
    $app.logger().error("kirim ulang kode verifikasi gagal", "error", String(x));
    O.invalidate(email, "verify");
    return L.err(e, 502, "Email verifikasi gagal dikirim. Coba lagi sebentar lagi.");
  }
  L.noStore(e);
  return e.json(200, { ok: true, wait: Math.round(O.RESEND_COOLDOWN_MS / 1000) });
});

// ---------- lupa password: minta kode ----------
// Body: { email }. Balasan SELALU sama (ada / tidak ada akunnya, kena batas kirim atau tidak),
// jadi endpoint ini tidak bisa dipakai untuk menebak email mana yang terdaftar.
routerAdd("POST", "/ib/auth/forgot", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const O = require(`${__hooks}/otp.js`);
  const b = L.body(e);
  const email = L.str(b.email, 200).toLowerCase();
  if (!L.EMAIL_RE.test(email)) return L.err(e, 400, "Format email tidak valid.");
  // Tanpa CAPTCHA, endpoint ini bisa dipakai membanjiri kotak masuk orang lain dengan kode reset.
  const cap = require(`${__hooks}/captcha.js`).check(b.captcha);
  if (!cap.ok) return e.json(cap.status, { error: cap.error, captcha: true });
  L.noStore(e);
  const same = { ok: true, wait: Math.round(O.RESEND_COOLDOWN_MS / 1000) };

  try { $app.findAuthRecordByEmail("users", email); } catch (_) { return e.json(200, same); }

  const issued = O.issueCode(email, "reset", "");
  if (!issued.ok) return e.json(200, same); // kena jeda / batas: diam-diam tidak mengirim
  try {
    O.sendCodeEmail(email, "reset", issued.code);
  } catch (x) {
    $app.logger().error("kirim kode reset kata sandi gagal", "error", String(x));
    O.invalidate(email, "reset");
  }
  return e.json(200, same);
});

// ---------- lupa password: pasang password baru ----------
// Body: { email, code, password }. Kode benar -> password diganti, SEMUA sesi lama dicabut, email dianggap terverifikasi.
// Tidak ada login otomatis: pengguna masuk sendiri dengan password barunya.
routerAdd("POST", "/ib/auth/reset", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const O = require(`${__hooks}/otp.js`);
  const b = L.body(e);
  const email = L.str(b.email, 200).toLowerCase();
  const code = L.str(b.code, 12);
  const password = String(b.password || "");
  if (!L.EMAIL_RE.test(email) || !O.CODE_RE.test(code)) return L.err(e, 400, O.BAD_CODE);
  // password dicek SEBELUM kode dipakai, supaya kode yang benar tidak hangus gara-gara password terlalu pendek
  if (password.length < 8 || password.length > 71) return L.err(e, 400, "Kata sandi harus 8-71 karakter.");

  const r = O.verifyCode(email, "reset", code, null);
  if (!r.ok) return L.err(e, 400, r.locked ? "Terlalu banyak percobaan salah. Minta kode baru." : O.BAD_CODE);

  let rec;
  try { rec = $app.findAuthRecordByEmail("users", email); } catch (_) { return L.err(e, 400, O.BAD_CODE); }
  try {
    rec.setPassword(password);
    rec.refreshTokenKey(); // token lama di semua perangkat langsung tidak berlaku
    rec.setVerified(true); // pemilik email terbukti menerima kode
    $app.save(rec);
  } catch (x) {
    $app.logger().error("reset kata sandi gagal disimpan", "error", String(x));
    return L.err(e, 400, "Kata sandi baru ditolak. Coba kata sandi lain.");
  }
  O.discard(email, "verify");
  require(`${__hooks}/loginlock.js`).clear(email); // jalan keluar bila akun sempat terkunci karena salah-salah login
  L.noStore(e);
  return e.json(200, { ok: true });
});

// ---------- pembersihan ----------
// Kode kedaluwarsa dihapus tiap jam (baris dipertahankan 1 jam setelah kedaluwarsa untuk hitungan batas kirim).
cronAdd("indraaCodesCleanup", "17 * * * *", () => {
  $app.db()
    .newQuery("DELETE FROM email_codes WHERE expiresAt < {:t} AND lastSentAt < {:t}")
    .bind({ t: Date.now() - 60 * 60 * 1000 })
    .execute();
});

// ---------- matikan jalur bawaan PocketBase yang akan menyaingi alur di atas ----------
// (alur bawaan memakai tautan, bukan kode, dan tidak lewat aturan batas di sini)
onRecordRequestPasswordResetRequest((e) => {
  throw new BadRequestError("Gunakan menu Lupa kata sandi di situs web.");
}, "users");
onRecordRequestVerificationRequest((e) => {
  throw new BadRequestError("Gunakan kode verifikasi yang dikirim saat mendaftar.");
}, "users");
