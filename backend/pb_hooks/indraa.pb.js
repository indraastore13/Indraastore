/// <reference path="../pb_data/types.d.ts" />
// API Indraa Store di atas PocketBase. Semua route berawalan /ib (menghindari bentrok dengan /api bawaan PocketBase).
// Kontrak mengikuti README frontend, dengan satu perbedaan: sesi memakai header Authorization (token), bukan cookie.
// Galat berbentuk { "error": "..." }.
// Catatan: handler berjalan di runtime terpisah, jadi TIDAK boleh memakai variabel/fungsi di level atas file ini.
// Semua helper & konstanta ada di lib.js dan dimuat lewat require() di dalam tiap handler.

routerAdd("GET", "/ib/health", (e) => e.json(200, { ok: true }));

// ======================= AUTH =======================
routerAdd("POST", "/ib/auth/register", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const O = require(`${__hooks}/otp.js`);
  const b = L.body(e);
  const username = L.str(b.username, 32);
  const ingame = L.str(b.ingame, 32);
  const email = L.str(b.email, 200).toLowerCase();
  const password = String(b.password || "");

  if (!username || !ingame || !email || !password) return L.err(e, 400, "Semua kolom wajib diisi.");
  if (!L.SAFE_NAME.test(username) || !L.SAFE_NAME.test(ingame)) return L.err(e, 400, "Username hanya boleh huruf, angka, spasi, . _ - (2-32 karakter).");
  if (L.reservedName(username)) return L.err(e, 400, "Username ini tidak tersedia. Pilih username lain.");
  if (!L.EMAIL_RE.test(email)) return L.err(e, 400, "Format email tidak valid.");
  if (password.length < 8 || password.length > 71) return L.err(e, 400, "Kata sandi harus 8-71 karakter.");

  // CAPTCHA diperiksa sebelum apa pun yang menyentuh akun atau mengirim email.
  const cap = require(`${__hooks}/captcha.js`).check(b.captcha);
  if (!cap.ok) return e.json(cap.status, { error: cap.error, captcha: true });

  // Email yang sudah terverifikasi tidak bisa didaftarkan lagi. Akun yang BELUM terverifikasi boleh
  // didaftarkan ulang (menimpa data lama), supaya orang lain tidak bisa "memblokir" email Anda
  // dengan mendaftarkannya lebih dulu. Akun admin tidak pernah ditimpa.
  let existing = null;
  try { existing = $app.findAuthRecordByEmail("users", email); } catch (_) { existing = null; }
  if (existing && (existing.verified() || existing.getString("role") === "admin")) {
    return L.err(e, 400, "Email sudah terdaftar.");
  }

  // 1) siapkan kode + ticket (di sini batas kirim / jeda diperiksa, sebelum data akun disentuh)
  const tk = O.newTicket();
  const issued = O.issueCode(email, "verify", tk.hash);
  if (!issued.ok) {
    if (issued.reason === "cooldown") return e.json(429, { error: "Tunggu " + issued.wait + " detik sebelum meminta kode lagi.", wait: issued.wait });
    if (issued.reason === "limit") return L.err(e, 429, "Terlalu sering meminta kode. Coba lagi dalam 1 jam.");
    return L.err(e, 503, "Layanan sedang sibuk. Coba lagi beberapa menit lagi.");
  }

  // 2) buat / timpa akun (belum terverifikasi = belum bisa login)
  try {
    const rec = existing || new Record($app.findCollectionByNameOrId("users"));
    rec.setEmail(email);
    rec.setPassword(password);
    rec.set("username", username);
    rec.set("ingame", ingame);
    rec.set("role", "user"); // admin hanya diberikan manual lewat panel PocketBase
    rec.setVerified(false);
    if (existing) rec.refreshTokenKey();
    $app.save(rec);
  } catch (x) {
    $app.logger().error("register gagal", "error", String(x));
    O.discard(email, "verify");
    return L.err(e, 400, "Registrasi gagal. Periksa data Anda.");
  }

  // 3) kirim kode ke email
  try {
    O.sendCodeEmail(email, "verify", issued.code);
  } catch (x) {
    $app.logger().error("kirim kode verifikasi gagal", "error", String(x));
    O.invalidate(email, "verify");
    return L.err(e, 502, "Email verifikasi gagal dikirim. Coba lagi sebentar lagi.");
  }

  L.noStore(e);
  // TIDAK ada token di sini: sesi baru diberikan setelah kode benar (POST /ib/auth/verify-email).
  return e.json(200, { pending: true, email: email, ticket: tk.ticket, wait: Math.round(O.RESEND_COOLDOWN_MS / 1000) });
});

routerAdd("POST", "/ib/auth/login", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const LK = require(`${__hooks}/loginlock.js`);
  const b = L.body(e);
  const email = L.str(b.email, 200).toLowerCase();
  const password = String(b.password || "");
  if (!email || !password) return L.err(e, 400, "Email dan kata sandi wajib diisi.");

  // CAPTCHA lebih dulu: tebakan password tanpa token lolos CAPTCHA tidak sampai ke penghitung gagal-login
  // (jadi orang lain juga tidak bisa mengunci akun Anda dengan menembak email Anda).
  const cap = require(`${__hooks}/captcha.js`).check(b.captcha);
  if (!cap.ok) return e.json(cap.status, { error: cap.error, captcha: true });

  // Email yang sedang dikunci ditolak SEBELUM password diperiksa (termasuk bila password-nya benar).
  if (LK.isLocked(email)) return L.err(e, 429, LK.MSG);

  let rec = null;
  try { rec = $app.findAuthRecordByEmail("users", email); } catch (_) { rec = null; }
  if (!rec || !rec.validatePassword(password)) {
    // dicatat untuk email apa pun (ada/tidak), supaya balasannya tidak membedakan akun yang ada
    if (LK.recordFailure(email)) return L.err(e, 429, LK.MSG);
    return L.err(e, 401, "Email atau kata sandi salah.");
  }
  LK.clear(email); // password benar: penghitung gagal dihapus

  // Akun diblokir admin: tidak ada sesi. Dicek setelah password terbukti benar (tidak membocorkan email mana yang terdaftar).
  if (rec.getBool("blocked")) {
    return e.json(403, { error: "Akun Anda diblokir. Hubungi admin toko lewat email atau WhatsApp jika ini keliru.", blocked: true });
  }

  // Password benar tetapi email belum diverifikasi: tidak ada sesi. (Status ini baru diberitahukan
  // setelah password terbukti benar, jadi tidak membocorkan email mana yang terdaftar.)
  if (!rec.verified()) {
    return e.json(403, {
      error: "Email belum diverifikasi. Daftar ulang dengan email yang sama untuk mendapatkan kode verifikasi baru.",
      needsVerify: true,
      email: email,
    });
  }

  L.noStore(e);
  return e.json(200, L.sessionOut(rec));
});

// Token bersifat stateless: logout = klien membuang token. (Untuk memaksa semua perangkat keluar, ganti password akun.)
routerAdd("POST", "/ib/auth/logout", (e) => e.json(200, { ok: true }));

routerAdd("GET", "/ib/auth/me", (e) => {
  const L = require(`${__hooks}/lib.js`);
  L.noStore(e);
  const u = L.currentUser(e);
  return e.json(200, u ? L.userOut(u) : null);
});

// ======================= PENGATURAN TOKO =======================
routerAdd("GET", "/ib/settings", (e) => {
  const L = require(`${__hooks}/lib.js`);
  L.noStore(e);
  return e.json(200, L.settingsOut(L.settingsRecord($app)));
});

routerAdd("PATCH", "/ib/settings", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  const b = L.body(e);

  let out;
  $app.runInTransaction((tx) => {
    const rec = L.settingsRecord(tx);
    const cur = L.settingsOut(rec);
    if (typeof b.storeOpen === "boolean") rec.set("storeOpen", b.storeOpen);

    // prices & fruitStock dikirim PARSIAL ({ "12": 5000 }) -> digabung dengan data yang ada
    if (b.prices && typeof b.prices === "object") {
      Object.keys(b.prices).forEach((k) => {
        const n = Number(b.prices[k]);
        // Sumber harga adalah tabel `services`; settings.prices hanya cermin untuk klien lama (APK versi lama).
        if (L.serviceOf(tx, k) && isFinite(n) && n >= 0 && n <= 1000000000) {
          const sr = tx.findFirstRecordByFilter("services", "sid = {:s}", { s: Number(k) });
          sr.set("price", Math.round(n));
          tx.save(sr);
          cur.prices[k] = Math.round(n);
        }
      });
    }
    if (b.fruitStock && typeof b.fruitStock === "object") {
      Object.keys(b.fruitStock).forEach((k) => {
        const n = Number(b.fruitStock[k]);
        const svc = L.serviceOf(tx, k);
        if (svc && svc.category === "fruit" && isFinite(n) && n >= 0 && n <= 100000) cur.fruitStock[k] = Math.round(n);
      });
    }
    rec.set("prices", cur.prices);
    rec.set("fruitStock", cur.fruitStock);
    tx.save(rec);
    out = L.settingsOut(rec);
  });
  const parts = [];
  if (typeof b.storeOpen === "boolean") parts.push("toko " + (b.storeOpen ? "dibuka" : "ditutup"));
  if (b.prices && typeof b.prices === "object") parts.push("harga " + Object.keys(b.prices).length + " layanan");
  if (b.fruitStock && typeof b.fruitStock === "object") parts.push("stok buah " + Object.keys(b.fruitStock).length + " item");
  require(`${__hooks}/audit.js`).log($app, u, "settings.update", "Pengaturan toko", parts.join(", "));
  return e.json(200, out);
});

// ======================= STATISTIK PUBLIK =======================
// Angka-angka ini dipakai bagian "Kenapa Indraa Store" dan ringkasan rating, jadi semuanya dihitung dari data asli.
routerAdd("GET", "/ib/stats", (e) => {
  const completedOrders = $app.countRecords("orders", $dbx.hashExp({ status: "done" }));
  const soldAccounts = $app.countRecords("accounts", $dbx.hashExp({ status: "terjual" }));
  const members = $app.countRecords("users", $dbx.hashExp({ verified: true }));
  let reviewCount = 0;
  let ratingAvg = 0;
  try {
    const row = new DynamicModel({ n: 0, avg: 0 });
    $app.db().newQuery("SELECT COUNT(*) AS n, COALESCE(AVG(CAST(rating AS REAL)), 0) AS avg FROM testimoni").one(row);
    reviewCount = row.n;
    ratingAvg = Math.round(row.avg * 10) / 10;
  } catch (_) { /* rating dibiarkan 0 */ }
  e.response.header().set("Cache-Control", "public, max-age=30");
  return e.json(200, { completedOrders: completedOrders, soldAccounts: soldAccounts, members: members, reviewCount: reviewCount, ratingAvg: ratingAvg });
});

// ======================= PESANAN =======================
routerAdd("GET", "/ib/orders/mine", (e) => {
  const L = require(`${__hooks}/lib.js`);
  L.noStore(e);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  const list = $app.findRecordsByFilter("orders", "uid = {:uid}", "-created", 500, 0, { uid: u.id });
  return e.json(200, require(`${__hooks}/creds.js`).mark(list, u.id));
});

routerAdd("GET", "/ib/orders", (e) => {
  const L = require(`${__hooks}/lib.js`);
  L.noStore(e);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  const list = $app.findRecordsByFilter("orders", "id != ''", "-created", 2000, 0);
  return e.json(200, require(`${__hooks}/creds.js`).mark(list, ""));
});

routerAdd("POST", "/ib/orders", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!require(`${__hooks}/ratelimit.js`).hit($app, "order:" + u.id, 30, 60 * 60 * 1000)) return L.err(e, 429, "Terlalu banyak percobaan membuat pesanan. Coba lagi dalam beberapa menit.");
  const b = L.body(e);

  let ingame = L.str(b.ingame, 32);
  const note = L.str(b.note, 500);
  const items = Array.isArray(b.items) ? b.items : [];
  if (items.length < 1 || items.length > 30) return L.err(e, 400, "Keranjang kosong atau terlalu banyak item.");

  const pending = $app.countRecords("orders", $dbx.hashExp({ uid: u.id, status: "pending" }));
  if (pending + items.length > 40) return L.err(e, 400, "Terlalu banyak pesanan berstatus menunggu.");

  const st = L.settingsOut(L.settingsRecord($app));
  if (!st.storeOpen) return L.err(e, 400, "Toko sedang tutup.");

  // Harga & nama layanan SELALU dihitung server (katalog + override admin); nilai dari klien diabaikan.
  const P = require(`${__hooks}/promo.js`);
  const priced = P.priceLines(items, st, $app);
  if (priced.error) return L.err(e, 400, priced.error);
  const lines = priced.lines;
  const promoCode = P.normalizeCode(b.promo);

  // Layanan joki wajib menyertakan data akses akun (username, password, 2 backup code). Divalidasi dan dienkripsi
  // SEBELUM pesanan dibuat; kunci belum siap = checkout ditolak (data tidak pernah disimpan polos).
  const C = require(`${__hooks}/creds.js`);
  let credBlob = "";
  if (C.needsCreds(lines)) {
    if (!C.ready()) return L.err(e, 503, "Penyimpanan data akun belum aktif. Hubungi admin lewat email.");
    const v = C.clean(b.creds);
    if (v.error) return L.err(e, 400, v.error);
    try { credBlob = C.seal(v.data); } catch (_) {
      $app.logger().error("enkripsi data akun gagal");
      return L.err(e, 500, "Gagal mengamankan data akun.");
    }
    ingame = v.data.u; // joki: username Roblox diambil dari data akun, bukan dari kolom terpisah
  } else if (!L.SAFE_NAME.test(ingame)) {
    return L.err(e, 400, "Username Roblox tidak valid.");
  }

  const out = [];
  let promoError = "";
  try {
    $app.runInTransaction((tx) => {
      // Kode promo diperiksa DI DALAM transaksi: kuota terakhir tidak bisa direbut dua pembeli sekaligus.
      let discounts = lines.map(() => 0);
      let usedCode = "";
      const checkoutId = $security.randomString(12);
      if (promoCode) {
        const ev = P.evaluate(tx, promoCode, u.id, P.subtotalOf(lines));
        if (!ev.ok) { promoError = ev.error; return; }
        discounts = P.splitDiscount(lines.map((l) => l.price), ev.discount);
        usedCode = ev.code;
      }
      const sr = L.settingsRecord(tx);
      let seq = sr.getInt("orderSeq");
      const col = tx.findCollectionByNameOrId("orders");
      lines.forEach((ln, i) => {
        seq++;
        const rec = new Record(col);
        rec.set("code", "BJK-" + (seq < 1000 ? ("00" + seq).slice(-3) : String(seq)));
        rec.set("user", u.getString("username"));
        rec.set("uid", u.id);
        rec.set("serviceId", ln.svc.id);
        rec.set("qty", ln.qty);
        rec.set("service", ln.svc.name);
        rec.set("price", ln.price - discounts[i]);
        rec.set("discount", discounts[i]);
        rec.set("promoCode", usedCode);
        rec.set("checkoutId", checkoutId);
        rec.set("status", "pending");
        rec.set("date", L.todayWib());
        rec.set("ingame", ingame);
        rec.set("note", note);
        tx.save(rec);
        out.push(L.orderOut(rec));
      });
      if (credBlob) C.save(tx, checkoutId, u.id, credBlob);
      sr.set("orderSeq", seq);
      tx.save(sr);
    });
  } catch (x) {
    $app.logger().error("buat pesanan gagal", "error", String(x));
    return L.err(e, 500, "Gagal membuat pesanan.");
  }
  if (promoError) return L.err(e, 400, promoError);

  // Email konfirmasi masuk antrean (dikirim cron); gagal kirim tidak memengaruhi pesanan.
  require(`${__hooks}/mailer.js`).notifyOrdersCreated($app, u.id, u.getString("username"), out);
  // Admin juga diberi tahu (tanpa data akun joki, hanya penanda sudah diisi).
  require(`${__hooks}/mailer.js`).notifyAdminOrdersCreated($app, { username: u.getString("username"), email: u.getString("email") }, out, !!credBlob);
  // Push ke aplikasi Android admin (tanpa data akun joki). Gagal kirim tidak memengaruhi pesanan.
  require(`${__hooks}/push.js`).orderCreated($app, u.getString("username"), out);
  return e.json(200, out);
});

routerAdd("PATCH", "/ib/orders/{id}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  const status = L.str(L.body(e).status, 16);
  if (L.STATUSES.indexOf(status) < 0) return L.err(e, 400, "Status tidak valid.");

  let rec;
  try { rec = $app.findRecordById("orders", e.request.pathValue("id")); } catch (_) { return L.err(e, 404, "Pesanan tidak ditemukan."); }

  if (!L.isAdmin(u)) {
    // pengguna biasa: hanya boleh membatalkan pesanan MILIKNYA yang masih menunggu
    if (rec.getString("uid") !== u.id) return L.err(e, 403, "Bukan pesanan Anda.");
    if (status !== "cancel" || rec.getString("status") !== "pending") return L.err(e, 403, "Pesanan tidak dapat diubah.");
  }
  const before = rec.getString("status");
  rec.set("status", status);
  $app.save(rec);
  // Admin mengubah status -> pembeli diberi tahu lewat email. (Pembeli membatalkan sendiri: tidak perlu email.)
  if (L.isAdmin(u) && status !== before) {
    require(`${__hooks}/audit.js`).log($app, u, "order.status", rec.getString("code"), before + " -> " + status + " (" + rec.getString("service") + ", " + rec.getString("user") + ")");
    const o = L.orderOut(rec);
    require(`${__hooks}/mailer.js`).notifyOrderStatus($app, rec.getString("uid"), rec.getString("user"), o, status);
    require(`${__hooks}/push.js`).orderStatus($app, rec.getString("uid"), o, status);
  }
  else if (!L.isAdmin(u) && status === "cancel" && before !== "cancel") {
    require(`${__hooks}/mailer.js`).notifyAdminOrderCancelled($app, { username: u.getString("username") }, L.orderOut(rec));
    require(`${__hooks}/push.js`).orderCancelledByBuyer($app, u.getString("username"), L.orderOut(rec));
  }
  return e.json(200, L.orderOut(rec));
});

routerAdd("DELETE", "/ib/orders/{id}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  let gone = "";
  try {
    const rec = $app.findRecordById("orders", e.request.pathValue("id"));
    gone = rec.getString("code");
    $app.delete(rec);
  } catch (_) { return L.err(e, 404, "Pesanan tidak ditemukan."); }
  require(`${__hooks}/audit.js`).log($app, u, "order.delete", gone, "");
  return e.json(200, { ok: true });
});

// ======================= AKUN (marketplace) =======================
routerAdd("GET", "/ib/accounts", (e) => {
  const L = require(`${__hooks}/lib.js`);
  L.noStore(e);
  const viewer = L.currentUser(e);
  const list = $app.findRecordsByFilter("accounts", "id != ''", "-created", 1000, 0);
  return e.json(200, list.map((r) => L.accountOut(r, viewer)));
});

routerAdd("POST", "/ib/accounts", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  const p = L.accountPatch(L.body(e), false);
  if (p.error) return L.err(e, 400, p.error);
  const rec = new Record($app.findCollectionByNameOrId("accounts"));
  Object.keys(p.fields).forEach((k) => rec.set(k, p.fields[k]));
  if (p.fields.status !== "reserved") { rec.set("reservedBy", ""); rec.set("reservedAt", 0); }
  $app.save(rec);
  require(`${__hooks}/audit.js`).log($app, u, "account.create", rec.getString("nama"), "harga " + rec.getInt("harga"));
  return e.json(200, L.accountOut(rec, u));
});

routerAdd("PATCH", "/ib/accounts/{id}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  let rec;
  try { rec = $app.findRecordById("accounts", e.request.pathValue("id")); } catch (_) { return L.err(e, 404, "Akun tidak ditemukan."); }
  const p = L.accountPatch(L.body(e), true);
  if (p.error) return L.err(e, 400, p.error);
  Object.keys(p.fields).forEach((k) => rec.set(k, p.fields[k]));
  if (p.fields.status !== undefined && p.fields.status !== "reserved") { rec.set("reservedBy", ""); rec.set("reservedAt", 0); }
  $app.save(rec);
  require(`${__hooks}/audit.js`).log($app, u, "account.update", rec.getString("nama"), Object.keys(p.fields).join(", "));
  return e.json(200, L.accountOut(rec, u));
});

routerAdd("DELETE", "/ib/accounts/{id}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  let gone = "";
  try {
    const rec = $app.findRecordById("accounts", e.request.pathValue("id"));
    gone = rec.getString("nama");
    $app.delete(rec);
  } catch (_) { return L.err(e, 404, "Akun tidak ditemukan."); }
  require(`${__hooks}/audit.js`).log($app, u, "account.delete", gone, "");
  return e.json(200, { ok: true });
});

// Reservasi ATOMIK: SQLite menjalankan transaksi tulis satu per satu, jadi dua pembeli tidak bisa memegang akun yang sama.
routerAdd("POST", "/ib/accounts/{id}/reserve", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  const id = e.request.pathValue("id");
  if (!require(`${__hooks}/ratelimit.js`).hit($app, "reserve:" + u.id, 30, 60 * 60 * 1000)) return L.err(e, 429, "Terlalu banyak percobaan reservasi. Coba lagi dalam beberapa menit.");

  let state = "ok";
  let result = null;
  let ord = null; // { rec, created }: pesanan yang menyertai reservasi ini
  const A = require(`${__hooks}/acc_orders.js`);
  try {
    $app.runInTransaction((tx) => {
      let rec;
      try { rec = tx.findRecordById("accounts", id); } catch (_) { state = "notfound"; return; }
      const now = Date.now();
      const status = rec.getString("status") || "tersedia";
      const at = rec.getInt("reservedAt");
      const expired = status === "reserved" && !!at && now - at > L.RESERVE_MS;
      const mine = status === "reserved" && rec.getString("reservedBy") === u.id && !expired;

      if (mine) { result = rec; ord = A.ensureOrder(tx, rec, u); return; } // sudah milik Anda: tidak memperpanjang waktu
      if (status === "terjual" || (status === "reserved" && !expired)) { state = "taken"; return; }

      const active = tx.countRecords("accounts", $dbx.exp(
        "status = 'reserved' AND reservedBy = {:u} AND reservedAt > {:t}",
        { u: u.id, t: now - L.RESERVE_MS }
      ));
      if (active >= L.MAX_ACTIVE_RESERVATIONS) { state = "limit"; return; }

      // Tanpa batas ini, satu pengguna bisa menahan akun incaran selamanya: reservasi, tunggu 15 menit, reservasi lagi.
      const since = new Date(now - 6 * 60 * 60 * 1000).toISOString().replace("T", " ");
      const tried = tx.countRecords("orders", $dbx.exp("accountId = {:a} AND uid = {:u} AND created >= {:t}", { a: rec.id, u: u.id, t: since }));
      if (tried >= 2) { state = "cooldown"; return; }

      rec.set("status", "reserved");
      rec.set("reservedBy", u.id);
      rec.set("reservedAt", now);
      tx.save(rec);
      A.cancelOthers(tx, rec.id, u.id); // pesanan menunggu pembeli sebelumnya (reservasinya sudah habis) ikut dibatalkan
      ord = A.ensureOrder(tx, rec, u);
      result = rec;
    });
  } catch (x) {
    $app.logger().error("reservasi gagal", "error", String(x));
    return L.err(e, 500, "Gagal mereservasi akun.");
  }
  if (state === "notfound") return L.err(e, 404, "Akun tidak ditemukan.");
  if (state === "taken") return L.err(e, 409, "Akun sudah direservasi atau terjual.");
  if (state === "limit") return L.err(e, 429, "Anda sudah mereservasi terlalu banyak akun. Selesaikan dulu pesanan sebelumnya.");
  if (state === "cooldown") return L.err(e, 429, "Anda sudah dua kali mereservasi akun ini dalam 6 jam terakhir. Hubungi admin lewat WhatsApp bila ingin melanjutkan.");
  const out = L.accountOut(result, u);
  const oo = L.orderOut(ord.rec);
  out.order = oo;
  if (ord.created) {
    // Sama seperti pesanan layanan: email ke pembeli dan admin, serta push ke admin. Gagal kirim tidak memengaruhi reservasi.
    require(`${__hooks}/mailer.js`).notifyOrdersCreated($app, u.id, u.getString("username"), [oo]);
    require(`${__hooks}/mailer.js`).notifyAdminOrdersCreated($app, { username: u.getString("username"), email: u.getString("email") }, [oo], false);
    require(`${__hooks}/push.js`).orderCreated($app, u.getString("username"), [oo]);
  }
  return e.json(200, out);
});

// ======================= TESTIMONI =======================
routerAdd("GET", "/ib/testimoni", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const list = $app.findRecordsByFilter("testimoni", "id != ''", "-created", 500, 0);
  const verified = L.doneUids();
  return e.json(200, list.map((r) => L.testimoniOut(r, verified)));
});

routerAdd("POST", "/ib/testimoni", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  const b = L.body(e);
  const layanan = L.str(b.layanan, 200);
  const pesan = L.str(b.pesan, 1000);
  if (!layanan || !pesan) return L.err(e, 400, "Layanan dan pesan wajib diisi.");

  const since = new Date(Date.now() - 3600 * 1000).toISOString().replace("T", " ");
  const recent = $app.countRecords("testimoni", $dbx.exp("uid = {:u} AND created >= {:t}", { u: u.id, t: since }));
  if (recent >= 5) return L.err(e, 429, "Terlalu banyak testimoni dalam satu jam terakhir.");

  const foto = L.userFoto(b.foto);
  if (foto === null) return L.err(e, 400, "Foto tidak valid. Unggah ulang gambar Anda.");

  const rec = new Record($app.findCollectionByNameOrId("testimoni"));
  rec.set("nama", u.getString("username"));
  rec.set("uid", u.id);
  rec.set("layanan", layanan);
  rec.set("rating", L.cleanRating(b.rating));
  rec.set("foto", foto);
  rec.set("pesan", pesan);
  $app.save(rec);
  return e.json(200, L.testimoniOut(rec, L.doneUids()));
});

routerAdd("POST", "/ib/testimoni/admin", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  const p = L.testimoniFields(L.body(e), false);
  if (p.error) return L.err(e, 400, p.error);
  if (!p.fields.nama || !p.fields.pesan) return L.err(e, 400, "Nama dan pesan wajib diisi.");
  const rec = new Record($app.findCollectionByNameOrId("testimoni"));
  Object.keys(p.fields).forEach((k) => rec.set(k, p.fields[k]));
  rec.set("uid", "");
  $app.save(rec);
  require(`${__hooks}/audit.js`).log($app, u, "testimoni.create", rec.getString("nama"), "");
  return e.json(200, L.testimoniOut(rec));
});

routerAdd("PATCH", "/ib/testimoni/{id}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  let rec;
  try { rec = $app.findRecordById("testimoni", e.request.pathValue("id")); } catch (_) { return L.err(e, 404, "Testimoni tidak ditemukan."); }

  if (!L.isAdmin(u)) {
    // Penulis boleh mengubah testimoninya sendiri (layanan, rating, ulasan, foto). Nama dan pemilik tidak bisa diubah.
    // Testimoni buatan admin (uid kosong) tidak punya pemilik, jadi hanya admin yang bisa mengubahnya.
    const owner = rec.getString("uid");
    if (!owner || owner !== u.id) return L.err(e, 403, "Bukan testimoni Anda.");
    const b = L.body(e);
    const layanan = L.str(b.layanan, 200);
    const pesan = L.str(b.pesan, 1000);
    if (!layanan || !pesan) return L.err(e, 400, "Layanan dan pesan wajib diisi.");
    let foto = rec.getString("foto");
    if (b.foto !== undefined) {
      foto = L.userFoto(b.foto);
      if (foto === null) return L.err(e, 400, "Foto tidak valid. Unggah ulang gambar Anda.");
    }
    rec.set("layanan", layanan);
    rec.set("rating", L.cleanRating(b.rating));
    rec.set("pesan", pesan);
    rec.set("foto", foto);
    $app.save(rec);
    return e.json(200, L.testimoniOut(rec, L.doneUids()));
  }

  const p = L.testimoniFields(L.body(e), true);
  if (p.error) return L.err(e, 400, p.error);
  Object.keys(p.fields).forEach((k) => rec.set(k, p.fields[k]));
  $app.save(rec);
  require(`${__hooks}/audit.js`).log($app, u, "testimoni.update", rec.getString("nama"), Object.keys(p.fields).join(", "));
  return e.json(200, L.testimoniOut(rec));
});

routerAdd("DELETE", "/ib/testimoni/{id}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  let rec;
  try { rec = $app.findRecordById("testimoni", e.request.pathValue("id")); } catch (_) { return L.err(e, 404, "Testimoni tidak ditemukan."); }
  // Admin boleh menghapus apa saja; penulis hanya testimoninya sendiri (uid kosong = buatan admin, bukan milik siapa pun).
  const owner = rec.getString("uid");
  if (!L.isAdmin(u) && (!owner || owner !== u.id)) return L.err(e, 403, "Bukan testimoni Anda.");
  try { $app.delete(rec); } catch (_) { return L.err(e, 500, "Gagal menghapus testimoni."); }
  if (L.isAdmin(u)) require(`${__hooks}/audit.js`).log($app, u, "testimoni.delete", rec.getString("nama"), "");
  return e.json(200, { ok: true });
});

// ======================= PENGGUNA (admin) =======================
routerAdd("GET", "/ib/users", (e) => {
  const L = require(`${__hooks}/lib.js`);
  L.noStore(e);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  const list = $app.findRecordsByFilter("users", "id != ''", "-created", 2000, 0);
  return e.json(200, list.map(L.userOut));
});

routerAdd("DELETE", "/ib/users/{uid}", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");
  if (!L.isAdmin(u)) return L.err(e, 403, "Hanya admin.");
  const uid = e.request.pathValue("uid");
  if (uid === u.id) return L.err(e, 400, "Tidak dapat menghapus akun sendiri.");
  let target;
  try { target = $app.findRecordById("users", uid); } catch (_) { return L.err(e, 404, "Pengguna tidak ditemukan."); }
  if (L.isAdmin(target)) return L.err(e, 400, "Akun admin tidak dapat dihapus dari sini.");
  const gone = target.getString("username");
  $app.delete(target);
  require(`${__hooks}/audit.js`).log($app, u, "user.delete", gone, "");
  return e.json(200, { ok: true });
});

// ======================= UNGGAH GAMBAR =======================
// Balasan: { "url": "..." }. Set env PUBLIC_URL = alamat publik API (mis. https://api-toko.contoh.my.id)
// supaya URL gambar absolut dan bisa dimuat dari domain frontend.
// Admin: tanpa batas. Pengguna biasa (foto testimoni): harus login, maksimal 10 unggahan per jam.
routerAdd("POST", "/ib/upload", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const u = L.currentUser(e);
  if (!u) return L.err(e, 401, "Silakan masuk terlebih dahulu.");

  if (!L.isAdmin(u)) {
    const since = new Date(Date.now() - 3600 * 1000).toISOString().replace("T", " ");
    const recent = $app.countRecords("uploads", $dbx.exp("uid = {:u} AND created >= {:t}", { u: u.id, t: since }));
    if (recent >= 10) return L.err(e, 429, "Terlalu banyak unggahan dalam satu jam terakhir.");
    const dayAgo = new Date(Date.now() - 24 * 3600 * 1000).toISOString().replace("T", " ");
    const today = $app.countRecords("uploads", $dbx.exp("uid = {:u} AND created >= {:t}", { u: u.id, t: dayAgo }));
    if (today >= 30) return L.err(e, 429, "Batas unggahan harian tercapai. Coba lagi besok.");
  }

  let files = [];
  try { files = e.findUploadedFiles("file"); } catch (_) { files = []; }
  if (!files || files.length === 0) return L.err(e, 400, "File tidak ditemukan.");

  const rec = new Record($app.findCollectionByNameOrId("uploads"));
  rec.set("file", files[0]);
  rec.set("uid", u.id);
  try {
    $app.save(rec); // tipe MIME (JPG/PNG/WEBP/GIF) dan ukuran (5 MB) divalidasi oleh field `file`
  } catch (x) {
    return L.err(e, 400, "File ditolak. Gunakan JPG, PNG, WEBP, atau GIF maksimal 5 MB.");
  }
  const base = ($os.getenv("PUBLIC_URL") || "").replace(/\/+$/, "");
  return e.json(200, { url: base + "/api/files/uploads/" + rec.id + "/" + rec.getString("file") });
});
