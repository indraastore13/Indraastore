// Helper bersama. Dimuat dari DALAM handler dengan: const L = require(`${__hooks}/lib.js`)
// (handler PocketBase berjalan di runtime terpisah, jadi variabel di luar handler tidak terlihat.)

const SAFE_NAME = /^[A-Za-z0-9 ._-]{2,32}$/;
// Username yang menyamar sebagai pengelola toko tidak boleh dipakai pengguna biasa (admin boleh).
const RESERVED_NAME = /admin|indraa|official|staff|moderator/i;
function reservedName(name) {
  return RESERVED_NAME.test(String(name || ""));
}
const EMAIL_RE = /^[A-Za-z0-9._%+\-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9\-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9\-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;
const STATUSES = ["pending", "process", "done", "cancel"];

// Daftar layanan ada di tabel `services` (dikelola admin). Jangan menyimpan hasilnya di variabel modul:
// modul ini di-cache per runtime, jadi data bisa basi. Selalu baca lewat serviceOf() pada saat dipakai.

function str(v, max) {
  return String(v === undefined || v === null ? "" : v).trim().slice(0, max);
}

// Body JSON mentah -> objek JS biasa (cara resmi di dokumentasi JSVM PocketBase).
function body(e) {
  try {
    const data = JSON.parse(toString(e.request.body));
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch (_) {
    return {};
  }
}

function noStore(e) {
  e.response.header().set("Cache-Control", "no-store");
}

function err(e, code, msg) {
  return e.json(code, { error: msg });
}

// ---------- sesi: token auth PocketBase dikirim klien lewat header "Authorization: Bearer <token>" ----------
// (frontend & API beda domain, jadi tidak memakai cookie lintas-situs yang sering diblokir browser)
function bearerToken(e) {
  const h = String(e.request.header.get("Authorization") || "").trim();
  if (!h) return "";
  return h.toLowerCase().indexOf("bearer ") === 0 ? h.substring(7).trim() : h;
}

// Mengembalikan record user yang sedang login, atau null.
function currentUser(e) {
  const token = bearerToken(e);
  if (!token) return null;
  try {
    const rec = $app.findAuthRecordByToken(token, "auth");
    // akun yang emailnya belum diverifikasi, atau yang diblokir admin, tidak boleh punya sesi (token dari jalur mana pun ditolak)
    if (rec && rec.collection().name === "users" && rec.verified() && !rec.getBool("blocked")) return rec;
  } catch (_) { /* token tidak valid / kedaluwarsa */ }
  return null;
}

function isAdmin(u) {
  return !!u && u.getString("role") === "admin";
}

// ---------- waktu ----------
function createdMs(rec) {
  return new Date(rec.getDateTime("created").string().replace(" ", "T")).getTime();
}

// Tanggal hari ini (WIB, UTC+7) format YYYY-MM-DD
function todayWib() {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

// ---------- serializer: bentuk JSON sesuai tipe di frontend ----------
function userOut(r) {
  return {
    uid: r.id,
    username: r.getString("username"),
    email: r.email(),
    role: r.getString("role") === "admin" ? "admin" : "user",
    ingame: r.getString("ingame"),
    joined: r.getDateTime("created").string().substring(0, 10),
    blocked: r.getBool("blocked"),
    blockedNote: r.getBool("blocked") ? r.getString("blockedNote") : "",
  };
}

// Balasan login/register: data user + token sesi (berlaku sesuai durasi token koleksi users, default 7 hari)
function sessionOut(r) {
  const o = userOut(r);
  o.token = r.newAuthToken();
  return o;
}

function orderOut(r) {
  return {
    id: r.id,
    code: r.getString("code"),
    user: r.getString("user"),
    uid: r.getString("uid"),
    serviceId: r.getInt("serviceId"),
    service: r.getString("service"),
    price: r.getInt("price"),
    qty: r.getInt("qty") || 1, // pesanan lama belum punya qty = 1
    status: r.getString("status"),
    date: r.getString("date"),
    ingame: r.getString("ingame"),
    note: r.getString("note"),
    discount: r.getInt("discount"),
    promoCode: r.getString("promoCode"),
    checkoutId: r.getString("checkoutId"),
    accountId: r.getString("accountId"), // terisi = pesanan pembelian akun (menu Akun); kosong = pesanan layanan
    createdAtMs: createdMs(r),
  };
}

// reservedBy hanya dibuka untuk admin & pemilik reservasi (id user tidak dibocorkan ke publik)
function accountOut(r, viewer) {
  const reservedBy = r.getString("reservedBy");
  const showOwner = viewer && (isAdmin(viewer) || viewer.id === reservedBy);
  return {
    id: r.id,
    nama: r.getString("nama"),
    level: r.getInt("level"),
    harga: r.getInt("harga"),
    status: r.getString("status") || "tersedia",
    gamepass: r.getString("gamepass"),
    permanent: r.getString("permanent"),
    fruitInv: r.getString("fruitInv"),
    item: r.getString("item"),
    title: r.getString("title"),
    keterangan: r.getString("keterangan"),
    foto: r.getString("foto"),
    createdAtMs: createdMs(r),
    reservedBy: showOwner && reservedBy ? reservedBy : null,
    reservedAt: r.getInt("reservedAt") || null,
  };
}

// verifiedSet = hasil doneUids(): pengguna yang punya pesanan berstatus selesai. Testimoni dari mereka
// diberi penanda "pembelian terverifikasi". Testimoni buatan admin (uid kosong) tidak pernah diberi penanda.
function testimoniOut(r, verifiedSet) {
  const uid = r.getString("uid");
  return {
    id: r.id,
    nama: r.getString("nama"),
    uid: uid,
    layanan: r.getString("layanan"),
    rating: r.getString("rating"),
    foto: r.getString("foto"),
    pesan: r.getString("pesan"),
    verified: !!(uid && verifiedSet && verifiedSet[uid]),
    createdAtMs: createdMs(r),
  };
}

// Kumpulan uid pengguna yang punya minimal satu pesanan selesai ({ uid: true }).
function doneUids() {
  const set = {};
  try {
    const rows = arrayOf(new DynamicModel({ uid: "" }));
    $app.db().newQuery("SELECT DISTINCT uid FROM orders WHERE status = 'done'").all(rows);
    rows.forEach((x) => { if (x.uid) set[x.uid] = true; });
  } catch (_) { /* tanpa penanda lebih baik daripada galat */ }
  return set;
}

// ---------- pengaturan toko ----------
function settingsRecord(app) {
  try {
    return app.findFirstRecordByFilter("store_settings", "id != ''");
  } catch (_) {
    const rec = new Record(app.findCollectionByNameOrId("store_settings"));
    rec.set("storeOpen", true);
    rec.set("prices", {});
    rec.set("fruitStock", {});
    rec.set("orderSeq", 0);
    app.save(rec);
    return rec;
  }
}

// Bentuk layanan untuk klien dan untuk perhitungan pesanan. `id` = nomor layanan (kolom sid), bukan id record.
function serviceOut(r) {
  return {
    id: r.getInt("sid"),
    name: r.getString("name"),
    price: r.getInt("price"),
    category: r.getString("category"),
    sub: r.getString("sub"),
    tag: r.getString("tag"),
    badge: r.getString("badge"),
    active: r.getBool("active"),
  };
}

// Mengembalikan layanan bernomor `id` atau null. `app` boleh $app atau tx (di dalam transaksi).
function serviceOf(app, id) {
  const n = Number(id);
  if (!isFinite(n) || Math.floor(n) !== n || n < 1) return null;
  try { return serviceOut(app.findFirstRecordByFilter("services", "sid = {:s}", { s: n })); } catch (_) { return null; }
}

function jsonField(rec, name) {
  try { return JSON.parse(rec.getString(name) || "{}") || {}; } catch (_) { return {}; }
}

function settingsOut(rec) {
  return { storeOpen: rec.getBool("storeOpen"), prices: jsonField(rec, "prices"), fruitStock: jsonField(rec, "fruitStock") };
}

// ---------- validasi ----------
function cleanRating(v) {
  const n = parseInt(String(v), 10);
  return String(Math.max(1, Math.min(5, isNaN(n) ? 5 : n)));
}

// foto = satu atau beberapa URL dipisah koma (http/https atau path relatif "/...")
function cleanFoto(v) {
  const urls = String(v || "").split(",").map((x) => x.trim()).filter(Boolean);
  for (let i = 0; i < urls.length; i++) {
    if (!/^(https?:\/\/|\/)[^\s]+$/i.test(urls[i])) return null;
  }
  return urls.join(", ");
}

// Apakah url PERSIS berupa berkas unggahan toko sendiri? Hanya dua bentuk yang lolos:
//   /api/files/uploads/<id>/<nama berkas>            (path relatif)
//   <PUBLIC_URL>/api/files/uploads/<id>/<nama berkas> (alamat publik API sendiri, https)
// Pemeriksaan lama hanya mencari potongan "/api/files/uploads/" di mana saja dalam teks, sehingga alamat luar seperti
// https://situs-lain.com/x?/api/files/uploads/ ikut lolos dan bisa dipakai melacak IP pengunjung atau menampilkan gambar liar.
function isOwnUpload(url) {
  const m = /^(https:\/\/[A-Za-z0-9.-]+(?::\d+)?)?\/api\/files\/uploads\/[A-Za-z0-9]{6,32}\/[A-Za-z0-9._-]{1,200}$/.exec(String(url || ""));
  if (!m) return false;
  if (!m[1]) return true;
  let pub = "";
  try { pub = String($os.getenv("PUBLIC_URL") || "").trim().replace(/\/+$/, ""); } catch (_) { pub = ""; }
  return pub !== "" && m[1].toLowerCase() === pub.toLowerCase();
}

// Foto testimoni dari pengguna biasa: satu URL, wajib berasal dari unggahan toko sendiri (lihat isOwnUpload).
// Mengembalikan string ("" jika kosong) atau null jika tidak valid.
function userFoto(v) {
  const foto = cleanFoto(v);
  if (foto === null || foto === "") return foto;
  if (foto.indexOf(",") !== -1 || foto.length > 2000) return null;
  return isOwnUpload(foto) ? foto : null;
}

function accountPatch(b, partial) {
  const f = {};
  const txt = (k, max) => { if (!partial || b[k] !== undefined) f[k] = str(b[k], max); };
  const int = (k) => {
    if (!partial || b[k] !== undefined) {
      const n = Number(b[k]);
      f[k] = isFinite(n) && n >= 0 && n <= 1000000000 ? Math.round(n) : 0;
    }
  };
  txt("nama", 200); txt("gamepass", 2000); txt("permanent", 2000); txt("fruitInv", 2000);
  txt("item", 2000); txt("title", 2000); txt("keterangan", 4000);
  int("level"); int("harga");
  if (!partial || b.foto !== undefined) {
    const foto = cleanFoto(b.foto);
    if (foto === null || foto.length > 6000) return { error: "URL foto tidak valid." };
    f.foto = foto;
  }
  if (!partial || b.status !== undefined) {
    const s = str(b.status, 16) || "tersedia";
    if (["tersedia", "terjual", "reserved"].indexOf(s) < 0) return { error: "Status akun tidak valid." };
    f.status = s;
  }
  return { fields: f };
}

function testimoniFields(b, partial) {
  const f = {};
  if (!partial || b.nama !== undefined) f.nama = str(b.nama, 64);
  if (!partial || b.layanan !== undefined) f.layanan = str(b.layanan, 200);
  if (!partial || b.pesan !== undefined) f.pesan = str(b.pesan, 1000);
  if (!partial || b.rating !== undefined) f.rating = cleanRating(b.rating);
  if (!partial || b.foto !== undefined) {
    const foto = cleanFoto(b.foto);
    if (foto === null || foto.length > 2000) return { error: "URL foto tidak valid." };
    f.foto = foto;
  }
  return { fields: f };
}

// ---------- pengajuan jual akun ----------
// Foto dari pengguna biasa: maksimal 5 URL, semuanya wajib berasal dari unggahan toko sendiri (/api/files/uploads/).
function userFotos(v) {
  const foto = cleanFoto(v);
  if (foto === null || foto === "") return foto;
  const urls = foto.split(", ");
  if (urls.length > 5 || foto.length > 6000) return null;
  for (let i = 0; i < urls.length; i++) {
    if (!isOwnUpload(urls[i])) return null;
  }
  return foto;
}

// Nomor WhatsApp: boleh diawali + atau 0, spasi dan tanda hubung dibuang. Mengembalikan angka saja, atau null bila tidak valid.
function cleanContact(v) {
  const raw = String(v || "").trim();
  if (!/^\+?[0-9][0-9 \-]{6,18}$/.test(raw)) return null;
  const digits = raw.replace(/[^0-9]/g, "");
  return digits.length >= 8 && digits.length <= 15 ? digits : null;
}

function offerFields(b) {
  const f = {};
  f.nama = str(b.nama, 200);
  if (f.nama.length < 3) return { error: "Judul akun minimal 3 karakter." };
  const level = Number(b.level);
  if (!isFinite(level) || level < 1 || level > 3000) return { error: "Level harus antara 1 dan 3000." };
  f.level = Math.round(level);
  const harga = Number(b.harga);
  if (!isFinite(harga) || harga < 1000 || harga > 1000000000) return { error: "Harga yang diinginkan minimal Rp 1.000." };
  f.harga = Math.round(harga);
  f.gamepass = str(b.gamepass, 2000); f.permanent = str(b.permanent, 2000); f.fruitInv = str(b.fruitInv, 2000);
  f.item = str(b.item, 2000); f.title = str(b.title, 2000); f.keterangan = str(b.keterangan, 4000);
  const foto = userFotos(b.foto);
  if (foto === null) return { error: "Foto tidak valid. Unggah ulang gambar Anda (maksimal 5)." };
  if (foto === "") return { error: "Minimal 1 foto akun wajib diunggah." };
  f.foto = foto;
  const contact = cleanContact(b.contact);
  if (contact === null) return { error: "Nomor WhatsApp tidak valid." };
  f.contact = contact;
  return { fields: f };
}

const OFFER_STATUSES = ["pending", "approved", "rejected"];

function offerOut(r) {
  return {
    id: r.id,
    user: r.getString("user"),
    nama: r.getString("nama"),
    level: r.getInt("level"),
    harga: r.getInt("harga"),
    gamepass: r.getString("gamepass"),
    permanent: r.getString("permanent"),
    fruitInv: r.getString("fruitInv"),
    item: r.getString("item"),
    title: r.getString("title"),
    keterangan: r.getString("keterangan"),
    foto: r.getString("foto"),
    contact: r.getString("contact"),
    status: r.getString("status") || "pending",
    adminNote: r.getString("adminNote"),
    listedId: r.getString("listedId"),
    createdAtMs: createdMs(r),
  };
}

const RESERVE_MS = 15 * 60 * 1000;
const MAX_ACTIVE_RESERVATIONS = 2;

module.exports = {
  SAFE_NAME, reservedName, isOwnUpload, EMAIL_RE, STATUSES, serviceOut, serviceOf,
  str, body, noStore, err,
  currentUser, isAdmin, sessionOut,
  createdMs, todayWib,
  userOut, orderOut, accountOut, testimoniOut, doneUids,
  userFotos, cleanContact, offerFields, offerOut, OFFER_STATUSES,
  settingsRecord, jsonField, settingsOut,
  cleanRating, cleanFoto, userFoto, accountPatch, testimoniFields,
  RESERVE_MS, MAX_ACTIVE_RESERVATIONS,
};
