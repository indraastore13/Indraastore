// Data akses akun joki: validasi, enkripsi, dan pembersihan. Dimuat dari DALAM handler:
//   const C = require(`${__hooks}/creds.js`)
//
// Aturan:
//  - isi (username, password, 2 backup code) dienkripsi AES-256-GCM dengan kunci dari environment INDRAA_CRED_KEY
//    (tepat 32 karakter). Kunci TIDAK disimpan di database, jadi backup pb_data saja tidak cukup untuk membacanya.
//  - kunci belum diatur / tidak valid = fitur menolak bekerja (tidak pernah menyimpan polos).
//  - data dihapus begitu semua pesanan dalam satu checkout berstatus selesai/batal (atau dihapus), dan paling lambat
//    MAX_AGE_DAYS hari setelah dibuat.
//  - jangan pernah menulis isi data ini ke log.

const L = require(`${__hooks}/lib.js`);

const MAX_AGE_DAYS = 30;
const USER_RE = /^[A-Za-z0-9_]{3,20}$/;
const CODE_RE = /^[A-Za-z0-9 \-]{4,32}$/;

function key() {
  const k = String($os.getenv("INDRAA_CRED_KEY") || "");
  if (k.length !== 32 || /^GANTI/i.test(k)) return "";
  return k;
}

function ready() {
  return key() !== "";
}

// Hanya layanan joki (selain buah) yang butuh akses akun.
function needsCreds(lines) {
  return lines.some((l) => l.svc.category !== "fruit");
}

// Mengembalikan { data } atau { error }.
function clean(c) {
  c = c && typeof c === "object" ? c : {};
  const username = String(c.username === undefined || c.username === null ? "" : c.username).trim();
  const password = String(c.password === undefined || c.password === null ? "" : c.password);
  const codes = (Array.isArray(c.codes) ? c.codes : []).map((x) => String(x === undefined || x === null ? "" : x).trim());
  if (!USER_RE.test(username)) return { error: "Username Roblox tidak valid (3-20 karakter: huruf, angka, garis bawah)." };
  if (password.length < 6 || password.length > 128 || /[\r\n]/.test(password)) return { error: "Kata sandi Roblox harus 6-128 karakter." };
  if (codes.length !== 2) return { error: "Isi tepat 2 backup code." };
  for (let i = 0; i < 2; i++) {
    if (!CODE_RE.test(codes[i])) return { error: "Backup code " + (i + 1) + " tidak valid." };
  }
  if (codes[0].toLowerCase() === codes[1].toLowerCase()) return { error: "Kedua backup code tidak boleh sama." };
  return { data: { u: username, p: password, c: codes } };
}

// Hasil: string terenkripsi. Melempar galat bila kunci belum siap.
function seal(data) {
  const k = key();
  if (!k) throw new Error("kunci enkripsi belum diatur");
  return $security.encrypt(toBytes(JSON.stringify(data)), k);
}

function open(blob) {
  const k = key();
  if (!k) throw new Error("kunci enkripsi belum diatur");
  return JSON.parse(toString($security.decrypt(blob, k)));
}

// Simpan baru atau timpa data milik satu checkout. `app` = $app atau tx.
function save(app, checkoutId, uid, blob) {
  let rec = null;
  try { rec = app.findFirstRecordByFilter("order_creds", "checkoutId = {:c}", { c: checkoutId }); } catch (_) { rec = null; }
  if (!rec) {
    rec = new Record(app.findCollectionByNameOrId("order_creds"));
    rec.set("checkoutId", checkoutId);
    rec.set("uid", uid);
  }
  rec.set("blob", blob);
  app.save(rec);
}

function find(checkoutId) {
  try { return $app.findFirstRecordByFilter("order_creds", "checkoutId = {:c}", { c: checkoutId }); } catch (_) { return null; }
}

// Hapus data satu checkout bila tidak ada lagi pesanan yang masih menunggu/diproses.
function purgeIfDone(checkoutId) {
  if (!checkoutId) return false;
  const active = $app.countRecords("orders", $dbx.exp("checkoutId = {:c} AND (status = 'pending' OR status = 'process')", { c: checkoutId }));
  if (active > 0) return false;
  const rec = find(checkoutId);
  if (rec) $app.delete(rec);
  return true;
}

// Set { checkoutId: true } untuk checkout yang masih menyimpan data akses. uid dikosongkan = semua (admin).
function credSet(uid) {
  const set = {};
  try {
    const rows = arrayOf(new DynamicModel({ checkoutId: "" }));
    const q = uid
      ? $app.db().newQuery("SELECT checkoutId FROM order_creds WHERE uid = {:u}").bind({ u: uid })
      : $app.db().newQuery("SELECT checkoutId FROM order_creds");
    q.all(rows);
    rows.forEach((x) => { if (x.checkoutId) set[x.checkoutId] = true; });
  } catch (_) { /* tanpa penanda lebih baik daripada galat */ }
  return set;
}

// Tambahkan hasCreds ke hasil orderOut. Data akses hanya relevan selama pesanan masih berjalan.
function mark(list, uid) {
  const set = credSet(uid);
  return list.map((r) => {
    const o = L.orderOut(r);
    o.hasCreds = !!(o.checkoutId && set[o.checkoutId] && (o.status === "pending" || o.status === "process"));
    return o;
  });
}

module.exports = { MAX_AGE_DAYS, ready, needsCreds, clean, seal, open, save, find, purgeIfDone, credSet, mark };
