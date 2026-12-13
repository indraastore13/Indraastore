// Kode promo + perhitungan harga keranjang. Dimuat dari DALAM handler: const P = require(`${__hooks}/promo.js`)
//
// Aturan:
//  - harga SELALU dihitung server (katalog + override admin); diskon dihitung server dari kode yang tersimpan di database
//  - satu kali checkout = satu pemakaian promo (semua baris keranjang berbagi checkoutId). Pesanan yang dibatalkan
//    tidak dihitung, jadi kuota dan jatah per pengguna kembali bila pesanan dibatalkan
//  - kuota dan jatah per pengguna diperiksa di dalam transaksi pembuatan pesanan, jadi dua pembeli tidak bisa menyalip kuota terakhir
//  - diskon dibagi rata ke tiap baris pesanan sesuai harga; `price` di pesanan = harga setelah diskon

const L = require(`${__hooks}/lib.js`);

const CODE_RE = /^[A-Z0-9_-]{3,24}$/;
const MAX_MS = 4102444800000; // tahun 2100: batas kewajaran untuk tanggal mulai/berakhir

// Semua layanan boleh dipesan lebih dari 1x dalam satu baris, kecuali kategori di NO_QTY_CATEGORIES (saat ini kosong).
// HARUS sama dengan frontend/src/modules/services/data/qty.ts.
const QTY_MAX = 99;
const NO_QTY_CATEGORIES = {};

function normalizeCode(v) {
  return String(v === undefined || v === null ? "" : v).trim().toUpperCase().replace(/\s+/g, "");
}

// ---------- harga keranjang ----------
// Jumlah per layanan. Tidak dikirim = 1. Hanya menerima angka bulat >= 1 (atau teks berisi 1-3 digit); selain itu 0 = tidak valid.
function parseQty(v) {
  if (v === undefined || v === null || v === "") return 1;
  if (typeof v === "string") return /^[0-9]{1,3}$/.test(v) && Number(v) >= 1 ? Number(v) : 0;
  if (typeof v !== "number") return 0;
  return isFinite(v) && Math.floor(v) === v && v >= 1 ? v : 0;
}

// items = [{serviceId, qty}], st = settingsOut(), app = $app. Mengembalikan { lines: [{svc, qty, unit, price}] } atau { error }.
// Harga TIDAK pernah diambil dari klien: price = harga satuan layanan di tabel `services` x jumlah, dihitung di sini.
function priceLines(items, st, app) {
  const lines = [];
  const seen = {};
  for (let i = 0; i < items.length; i++) {
    const svc = L.serviceOf(app, items[i] && items[i].serviceId);
    if (!svc) return { error: "Layanan tidak dikenal." };
    const id = String(svc.id);
    if (seen[id]) continue;
    seen[id] = true;
    if (!svc.active) return { error: svc.name + " sedang tidak tersedia." };
    const qty = parseQty(items[i] && items[i].qty);
    if (qty === 0) return { error: "Jumlah tidak valid." };
    if (qty > 1 && NO_QTY_CATEGORIES[svc.category]) return { error: svc.name + " hanya dapat dipesan 1x." };
    if (qty > QTY_MAX) return { error: "Jumlah maksimal " + QTY_MAX + " per layanan." };
    if (svc.category === "fruit" && st.fruitStock[id] !== undefined && st.fruitStock[id] <= 0) {
      return { error: "Stok " + svc.name + " sedang habis." };
    }
    if (svc.category === "fruit" && st.fruitStock[id] !== undefined && qty > st.fruitStock[id]) {
      return { error: "Stok " + svc.name + " tinggal " + st.fruitStock[id] + "." };
    }
    const unit = svc.price;
    lines.push({ svc: svc, qty: qty, unit: unit, price: unit * qty });
  }
  return { lines: lines };
}

function subtotalOf(lines) {
  return lines.reduce((s, l) => s + l.price, 0);
}

// ---------- hitung diskon ----------
// promo = { type, value, maxDiscount }. Hasil dibulatkan ke bawah dan tidak pernah melebihi subtotal.
function computeDiscount(promo, subtotal) {
  let d = 0;
  if (promo.type === "percent") {
    d = Math.floor((subtotal * promo.value) / 100);
    if (promo.maxDiscount > 0 && d > promo.maxDiscount) d = promo.maxDiscount;
  } else {
    d = promo.value;
  }
  return Math.max(0, Math.min(d, subtotal));
}

// Membagi total diskon ke baris sesuai harga (selisih pembulatan diisi dari baris pertama yang masih muat).
function splitDiscount(prices, total) {
  const sum = prices.reduce((s, p) => s + p, 0);
  const out = prices.map((p) => (sum > 0 ? Math.floor((total * p) / sum) : 0));
  let rest = total - out.reduce((s, x) => s + x, 0);
  for (let i = 0; i < out.length && rest > 0; i++) {
    const room = prices[i] - out[i];
    const add = Math.min(room, rest);
    out[i] += add;
    rest -= add;
  }
  return out;
}

// ---------- pemakaian ----------
function usesCount(app, code, uid) {
  const row = new DynamicModel({ n: 0 });
  let sql = "SELECT COUNT(DISTINCT checkoutId) AS n FROM orders WHERE promoCode = {:c} AND status != 'cancel' AND checkoutId != ''";
  const p = { c: code };
  if (uid) { sql += " AND uid = {:u}"; p.u = uid; }
  app.db().newQuery(sql).bind(p).one(row);
  return Number(row.n) || 0;
}

function findPromo(app, code) {
  try { return app.findFirstRecordByFilter("promo_codes", "code = {:c}", { c: code }); } catch (_) { return null; }
}

function promoView(r) {
  return {
    type: r.getString("type") === "fixed" ? "fixed" : "percent",
    value: r.getInt("value"),
    maxDiscount: r.getInt("maxDiscount"),
    minTotal: r.getInt("minTotal"),
    quota: r.getInt("quota"),
    perUser: r.getInt("perUser"),
    startsAt: r.getInt("startsAt"),
    expiresAt: r.getInt("expiresAt"),
    active: r.getBool("active"),
    featured: r.getBool("featured"),
  };
}

// Memeriksa kode untuk subtotal dan pengguna tertentu.
// Mengembalikan { ok: true, promo: <record>, code, discount } atau { ok: false, error }.
function evaluate(app, rawCode, uid, subtotal) {
  const code = normalizeCode(rawCode);
  if (!CODE_RE.test(code)) return { ok: false, error: "Kode promo tidak valid." };
  const rec = findPromo(app, code);
  if (!rec) return { ok: false, error: "Kode promo tidak valid." };
  const p = promoView(rec);
  const now = Date.now();
  if (!p.active) return { ok: false, error: "Kode promo tidak valid." };
  if (p.startsAt && now < p.startsAt) return { ok: false, error: "Kode promo belum berlaku." };
  if (p.expiresAt && now > p.expiresAt) return { ok: false, error: "Kode promo sudah berakhir." };
  if (p.minTotal > 0 && subtotal < p.minTotal) return { ok: false, error: "Kode promo berlaku untuk belanja minimal Rp " + String(p.minTotal).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "." };
  if (p.quota > 0 && usesCount(app, code, "") >= p.quota) return { ok: false, error: "Kuota kode promo sudah habis." };
  if (p.perUser > 0 && usesCount(app, code, uid) >= p.perUser) return { ok: false, error: "Anda sudah mencapai batas pemakaian kode ini." };
  const discount = computeDiscount(p, subtotal);
  if (discount <= 0) return { ok: false, error: "Kode promo tidak memberi potongan untuk pesanan ini." };
  return { ok: true, promo: rec, code: code, discount: discount };
}

// ---------- validasi input admin ----------
function promoFields(b, partial) {
  const f = {};
  const n = (v) => Number(v);
  if (!partial) {
    const code = normalizeCode(b.code);
    if (!CODE_RE.test(code)) return { error: "Kode harus 3-24 karakter: huruf, angka, - atau _." };
    f.code = code;
  }
  if (!partial || b.type !== undefined) {
    if (b.type !== "percent" && b.type !== "fixed") return { error: "Jenis potongan harus persen atau nominal." };
    f.type = b.type;
  }
  if (!partial || b.value !== undefined) {
    const v = n(b.value);
    if (!isFinite(v)) return { error: "Nilai potongan tidak valid." };
    const type = f.type || b.type;
    if (type === "percent" && (v < 1 || v > 100)) return { error: "Potongan persen harus antara 1 dan 100." };
    if (type === "fixed" && (v < 1000 || v > 1000000000)) return { error: "Potongan nominal minimal Rp 1.000." };
    f.value = Math.round(v);
  }
  const intField = (key, max, label) => {
    if (partial && b[key] === undefined) return null;
    const v = b[key] === "" || b[key] === null || b[key] === undefined ? 0 : n(b[key]);
    if (!isFinite(v) || v < 0 || v > max) return label + " tidak valid.";
    f[key] = Math.round(v);
    return null;
  };
  const errs = [
    intField("maxDiscount", 1000000000, "Batas potongan maksimal"),
    intField("minTotal", 1000000000, "Minimal belanja"),
    intField("quota", 10000000, "Kuota"),
    intField("perUser", 1000, "Batas per pengguna"),
  ].filter(Boolean);
  if (errs.length) return { error: errs[0] };
  const dateField = (key, label) => {
    if (partial && b[key] === undefined) return null;
    const v = b[key] === "" || b[key] === null || b[key] === undefined ? 0 : n(b[key]);
    if (!isFinite(v) || v < 0 || v > MAX_MS) return label + " tidak valid.";
    f[key] = Math.round(v);
    return null;
  };
  const derrs = [dateField("startsAt", "Tanggal mulai"), dateField("expiresAt", "Tanggal berakhir")].filter(Boolean);
  if (derrs.length) return { error: derrs[0] };
  if (f.startsAt && f.expiresAt && f.expiresAt <= f.startsAt) return { error: "Tanggal berakhir harus setelah tanggal mulai." };
  if (!partial || b.active !== undefined) f.active = b.active !== false && b.active !== "false" && b.active !== 0;
  if (!partial || b.note !== undefined) f.note = L.str(b.note, 200);
  if (!partial || b.featured !== undefined) f.featured = b.featured === true || b.featured === "true" || b.featured === 1;
  return { fields: f };
}

// ---------- keluaran ----------
// stat = { uses, saved } dari statsByCode()
function promoOut(r, stat) {
  const v = promoView(r);
  return {
    id: r.id,
    code: r.getString("code"),
    type: v.type,
    value: v.value,
    maxDiscount: v.maxDiscount,
    minTotal: v.minTotal,
    quota: v.quota,
    perUser: v.perUser,
    startsAt: v.startsAt,
    expiresAt: v.expiresAt,
    active: v.active,
    featured: v.featured,
    note: r.getString("note"),
    uses: stat ? stat.uses : 0,
    saved: stat ? stat.saved : 0,
    createdAtMs: L.createdMs(r),
  };
}

// { KODE: { uses, saved } } dari pesanan yang tidak dibatalkan
function statsByCode(app) {
  const map = {};
  try {
    const rows = arrayOf(new DynamicModel({ code: "", n: 0, saved: 0 }));
    app.db().newQuery(
      "SELECT promoCode AS code, COUNT(DISTINCT checkoutId) AS n, COALESCE(SUM(discount), 0) AS saved FROM orders " +
      "WHERE promoCode != '' AND status != 'cancel' AND checkoutId != '' GROUP BY promoCode"
    ).all(rows);
    rows.forEach((x) => { map[x.code] = { uses: Number(x.n) || 0, saved: Number(x.saved) || 0 }; });
  } catch (_) { /* tanpa statistik lebih baik daripada galat */ }
  return map;
}

// Promo yang boleh tampil sebagai banner di beranda: dicentang "Tampilkan di beranda", aktif, dalam periode, dan kuota belum habis.
// Hanya data yang aman untuk publik (tanpa catatan internal, jumlah pemakaian, atau batas per pengguna). Null bila tidak ada.
function featuredPromo(app) {
  let list = [];
  try { list = app.findRecordsByFilter("promo_codes", "featured = true && active = true", "-created", 20, 0); } catch (_) { return null; }
  const now = Date.now();
  for (let i = 0; i < list.length; i++) {
    const r = list[i];
    const p = promoView(r);
    const code = r.getString("code");
    if (p.startsAt && now < p.startsAt) continue;
    if (p.expiresAt && now > p.expiresAt) continue;
    if (p.quota > 0 && usesCount(app, code, "") >= p.quota) continue;
    return { code: code, type: p.type, value: p.value, maxDiscount: p.maxDiscount, minTotal: p.minTotal, expiresAt: p.expiresAt };
  }
  return null;
}

module.exports = {
  CODE_RE, normalizeCode, priceLines, subtotalOf, computeDiscount, splitDiscount,
  usesCount, findPromo, evaluate, promoFields, promoOut, statsByCode, featuredPromo,
};
