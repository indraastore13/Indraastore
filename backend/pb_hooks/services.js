// Pengelolaan layanan oleh admin. Dimuat dari DALAM handler dengan: const S = require(`${__hooks}/services.js`)
const L = require(`${__hooks}/lib.js`);

const MAX_SERVICES = 1000;
const KEY_RE = /^[a-z0-9][a-z0-9 ]{0,29}$/;

// Kunci kategori: huruf kecil, angka, spasi tunggal (dipakai sebagai nilai filter dan tidak ditampilkan mentah).
function key(v) {
  return String(v === undefined || v === null ? "" : v).toLowerCase().replace(/\s+/g, " ").trim();
}

// Memeriksa isi form. `cur` = layanan yang sedang diubah (PATCH) atau null (POST).
// Mengembalikan { error } atau { vals } berisi hanya field yang boleh ditulis.
function parse(b, cur) {
  const vals = {};
  const isNew = !cur;

  if (isNew || b.name !== undefined) {
    const name = L.str(b.name, 120);
    if (!name) return { error: "Nama layanan wajib diisi." };
    vals.name = name;
  }
  if (isNew || b.price !== undefined) {
    const n = Number(b.price);
    if (b.price === "" || b.price === null || !isFinite(n) || n < 0 || n > 1000000000) return { error: "Harga tidak valid." };
    vals.price = Math.round(n);
  }

  let category = cur ? cur.category : "";
  let sub = cur ? cur.sub : "";
  if (isNew || b.category !== undefined) category = key(b.category);
  if (isNew || b.sub !== undefined) sub = key(b.sub);
  if (!category) return { error: "Jenis layanan wajib dipilih." };
  if (!KEY_RE.test(category)) return { error: "Kategori hanya boleh huruf, angka, dan spasi (maks. 30 karakter)." };
  if (category === "fruit") {
    if (!sub) sub = "mythical";
  } else if (!sub || (b.category !== undefined && b.sub === undefined)) {
    sub = category; // layanan joki: kategori dan sub-kategori sama
  }
  if (!KEY_RE.test(sub)) return { error: "Sub-kategori hanya boleh huruf, angka, dan spasi (maks. 30 karakter)." };
  vals.category = category;
  vals.sub = sub;

  if (isNew || b.tag !== undefined) vals.tag = L.str(b.tag, 80);
  if (isNew || b.badge !== undefined) vals.badge = L.str(b.badge, 200);
  if (b.active !== undefined) {
    if (typeof b.active !== "boolean") return { error: "Status tidak valid." };
    vals.active = b.active;
  } else if (isNew) {
    vals.active = true;
  }
  return { vals: vals };
}

function findRec(app, sid) {
  const n = Number(sid);
  if (!isFinite(n) || Math.floor(n) !== n || n < 1) return null;
  try { return app.findFirstRecordByFilter("services", "sid = {:s}", { s: n }); } catch (_) { return null; }
}

// settings.prices dipertahankan sebagai cermin harga untuk klien lama (APK versi lama membaca harga dari sana).
function mirrorPrice(app, sid, price) {
  const sr = L.settingsRecord(app);
  const cur = L.settingsOut(sr);
  if (price === null) delete cur.prices[String(sid)];
  else cur.prices[String(sid)] = price;
  sr.set("prices", cur.prices);
  app.save(sr);
}

function forget(app, sid) {
  const sr = L.settingsRecord(app);
  const cur = L.settingsOut(sr);
  delete cur.prices[String(sid)];
  delete cur.fruitStock[String(sid)];
  sr.set("prices", cur.prices);
  sr.set("fruitStock", cur.fruitStock);
  app.save(sr);
}

module.exports = { MAX_SERVICES, parse, findRec, mirrorPrice, forget };
