/// <reference path="../pb_data/types.d.ts" />
// Pengirim antrean email: berjalan tiap menit. Email yang sudah terkirim dihapus dari antrean (isi email tidak disimpan lama).
// Handler cron berjalan di runtime terpisah, jadi semua helper dimuat lewat require() DI DALAM handler.
cronAdd("indraa-mail-queue", "* * * * *", () => {
  const M = require(`${__hooks}/mailer.js`);
  const BATCH = 15;          // maksimal email per menit (menjaga kuota harian Gmail)
  const LOCK_MS = 3 * 60 * 1000;
  const MAX_AGE_MS = 2 * 24 * 3600 * 1000;

  const s = $app.settings();
  if (!s.smtp.enabled) return; // SMTP belum diaktifkan: biarkan di antrean

  // buang email yang sudah terlalu lama / gagal terus
  try {
    const old = new Date(Date.now() - MAX_AGE_MS).toISOString().replace("T", " ");
    $app.findRecordsByFilter("mail_queue", "created < {:t} || attempts >= {:m}", "created", 200, 0, { t: old, m: M.MAX_ATTEMPTS })
      .forEach((r) => { try { $app.delete(r); } catch (_) { /* abaikan */ } });
  } catch (_) { /* antrean kosong */ }

  // klaim satu batch di dalam transaksi supaya dua putaran cron tidak mengirim email yang sama
  const claimed = [];
  try {
    $app.runInTransaction((tx) => {
      const now = Date.now();
      const rows = tx.findRecordsByFilter("mail_queue", "attempts < {:m} && lockUntil < {:n}", "created", BATCH, 0, { m: M.MAX_ATTEMPTS, n: now });
      rows.forEach((r) => {
        r.set("lockUntil", now + LOCK_MS);
        r.set("attempts", r.getInt("attempts") + 1);
        tx.save(r);
        claimed.push(r.id);
      });
    });
  } catch (x) {
    $app.logger().error("klaim antrean email gagal", "error", String(x));
    return;
  }

  claimed.forEach((id) => {
    let r = null;
    try {
      r = $app.findRecordById("mail_queue", id);
      const msg = new MailerMessage({
        from: { address: s.meta.senderAddress, name: s.meta.senderName },
        to: [{ address: r.getString("rcpt") }],
        subject: r.getString("subject"),
        html: r.getString("html"),
        text: r.getString("body"),
      });
      $app.newMailClient().send(msg);
      $app.delete(r); // terkirim
    } catch (x) {
      $app.logger().error("kirim email antrean gagal", "error", String(x));
      try {
        if (r) { r.set("lastError", String(x).slice(0, 480)); r.set("lockUntil", Date.now() + 2 * 60 * 1000); $app.save(r); }
      } catch (_) { /* abaikan */ }
    }
  });
});
