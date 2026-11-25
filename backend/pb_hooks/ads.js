// Iklan slide beranda. Dimuat dari DALAM handler: const A = require(`${__hooks}/ads.js`)
//
// Aturan:
//  - gambar wajib berupa URL https:// atau path relatif "/..." (bukan http://, bukan "//host", bukan skema lain)
//  - tujuan saat diketuk: "none" (tidak ke mana-mana), "page" (halaman di website, dari daftar PAGES), atau "wa" (WhatsApp dengan pesan sendiri)
//  - iklan publik hanya yang aktif dan sedang dalam rentang tanggal; urut berdasarkan `sort` lalu yang terbaru

const L = require(`${__hooks}/lib.js`);

const TARGETS = ["none", "page", "wa"];
// Halaman yang boleh dituju. Harus sama dengan AD_PAGES di frontend/src/modules/ads/types.ts.
const PAGES = ["services", "accounts", "sell", "testimoni", "help"];
const MAX_MS = 4102444800000; // tahun 2100
const MAX_ADS = 100;
const MAX_PUBLIC = 20;

function cleanImage(v) {
  const s = String(v === undefined || v === null ? "" : v).trim();
  if (!s || s.length > 2000 || s.indexOf(",") !== -1 || /\s/.test(s)) return null;
  if (/^https:\/\/[^\s/]/i.test(s)) return s;
  if (s.charAt(0) === "/" && s.charAt(1) !== "/") return s;
  return null;
}

// Memeriksa dan merapikan isi form. partial=true: hanya kolom yang dikirim yang diperiksa (PATCH).
// Untuk PATCH, route mengisi `target` dan `page` dari data tersimpan bila tidak dikirim, supaya pasangan keduanya tetap diperiksa.
function adFields(b, partial) {
  const f = {};
  if (!partial || b.image !== undefined) {
    const img = cleanImage(b.image);
    if (!img) return { error: "Gambar iklan wajib diisi (URL https:// atau hasil unggah)." };
    f.image = img;
  }
  if (!partial || b.title !== undefined) f.title = L.str(b.title, 80);
  if (!partial || b.target !== undefined) {
    if (TARGETS.indexOf(b.target) === -1) return { error: "Tujuan iklan tidak valid." };
    f.target = b.target;
  }
  const target = f.target || b.target;
  if (target === "page") {
    if (PAGES.indexOf(b.page) === -1) return { error: "Pilih halaman tujuan iklan." };
    f.page = b.page;
  } else if (!partial || b.target !== undefined) {
    f.page = "";
  }
  if (target === "wa") {
    if (!partial || b.waText !== undefined) f.waText = L.str(b.waText, 300);
  } else if (!partial || b.target !== undefined) {
    f.waText = "";
  }
  if (!partial || b.sort !== undefined) {
    const v = b.sort === "" || b.sort === null || b.sort === undefined ? 0 : Number(b.sort);
    if (!isFinite(v) || v < 0 || v > 9999) return { error: "Urutan harus angka 0 sampai 9999." };
    f.sort = Math.round(v);
  }
  const dateField = (key, label) => {
    if (partial && b[key] === undefined) return null;
    const v = b[key] === "" || b[key] === null || b[key] === undefined ? 0 : Number(b[key]);
    if (!isFinite(v) || v < 0 || v > MAX_MS) return label + " tidak valid.";
    f[key] = Math.round(v);
    return null;
  };
  const derr = [dateField("startsAt", "Tanggal mulai"), dateField("expiresAt", "Tanggal berakhir")].filter(Boolean);
  if (derr.length) return { error: derr[0] };
  if (f.startsAt && f.expiresAt && f.expiresAt <= f.startsAt) return { error: "Tanggal berakhir harus setelah tanggal mulai." };
  if (!partial || b.active !== undefined) f.active = b.active !== false && b.active !== "false" && b.active !== 0;
  return { fields: f };
}

// Bentuk untuk admin (lengkap).
function adOut(r) {
  return {
    id: r.id,
    title: r.getString("title"),
    image: r.getString("image"),
    target: r.getString("target") || "none",
    page: r.getString("page"),
    waText: r.getString("waText"),
    sort: r.getInt("sort"),
    active: r.getBool("active"),
    startsAt: r.getInt("startsAt"),
    expiresAt: r.getInt("expiresAt"),
    createdAtMs: L.createdMs(r),
  };
}

// Bentuk untuk publik: tanpa status aktif, tanggal, atau urutan internal.
function publicOut(r) {
  const target = r.getString("target") || "none";
  return {
    id: r.id,
    title: r.getString("title"),
    image: r.getString("image"),
    target: target,
    page: target === "page" ? r.getString("page") : "",
    waText: target === "wa" ? r.getString("waText") : "",
  };
}

// Iklan yang sedang tayang: aktif, sudah mulai, belum berakhir.
function publicList(app) {
  let list = [];
  try { list = app.findRecordsByFilter("ads", "active = true", "sort,-created", 200, 0); } catch (_) { return []; }
  const now = Date.now();
  const out = [];
  for (let i = 0; i < list.length && out.length < MAX_PUBLIC; i++) {
    const r = list[i];
    const s = r.getInt("startsAt");
    const x = r.getInt("expiresAt");
    if (s && now < s) continue;
    if (x && now > x) continue;
    out.push(publicOut(r));
  }
  return out;
}

module.exports = { TARGETS, PAGES, MAX_ADS, cleanImage, adFields, adOut, publicOut, publicList };
