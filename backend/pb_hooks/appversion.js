// Info versi aplikasi Android: sumber rilis = GitHub Releases, penyimpan = koleksi `app_release`.
// Dimuat dari DALAM handler dengan: const AV = require(`${__hooks}/appversion.js`)
//
// Environment (di service pocketbase-joki):
//   INDRAA_GITHUB_REPO  "pemilik/repo" tempat APK dirilis (mis. indraastore13/Indraastore). KOSONG = tidak mengecek GitHub.
//                       Repo harus PUBLIK, kalau tidak file APK di rilisnya tidak bisa diunduh pengguna.
//
// Aturan rilis: tag GitHub = versionName aplikasi (mis. v1.1), dan satu file *.apk dilampirkan di rilis itu.

const KEY = "main";
const REPO_RE = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;
// Hanya alamat unduhan rilis GitHub yang boleh sampai ke pengguna.
const APK_URL_RE = /^https:\/\/github\.com\/[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+\/releases\/download\/[^\s]+$/;
const VERSION_RE = /^v?(\d{1,4})(?:\.(\d{1,4}))?(?:\.(\d{1,4}))?(?:[-+][0-9A-Za-z.+-]*)?$/;

function env(name) { try { return String($os.getenv(name) || "").trim(); } catch (_) { return ""; } }
function repo() { const r = env("INDRAA_GITHUB_REPO"); return REPO_RE.test(r) ? r : ""; }

// "v1.2.3-beta" -> [1,2,3]; tidak valid -> null.
function parse(v) {
  const m = VERSION_RE.exec(String(v === undefined || v === null ? "" : v).trim());
  return m ? [Number(m[1]), Number(m[2] || 0), Number(m[3] || 0)] : null;
}
// -1 / 0 / 1; bila salah satu tidak valid, dianggap sama (tidak memicu update).
function cmp(a, b) {
  const x = parse(a), y = parse(b);
  if (!x || !y) return 0;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return 0;
}
// "v1.2-beta" -> "1.2" (bentuk angka dipertahankan seperti ditulis, supaya sama dengan versionName di aplikasi).
function cleanVersion(v) {
  const m = VERSION_RE.exec(String(v === undefined || v === null ? "" : v).trim());
  return m ? [m[1], m[2], m[3]].filter((s) => s !== undefined).join(".") : "";
}

function row(app, create) {
  try { return app.findFirstRecordByFilter("app_release", "key = {:k}", { k: KEY }); } catch (_) { /* belum ada */ }
  if (!create) return null;
  const r = new Record(app.findCollectionByNameOrId("app_release"));
  r.set("key", KEY);
  return r;
}

// Isi untuk aplikasi. `current` = versionName aplikasi yang bertanya (boleh kosong).
function view(app, current) {
  const r = row(app, false);
  const out = { latest: "", url: "", notes: "", published: "", size: 0, sha256: "", update: false, force: false };
  const min = r ? cleanVersion(r.getString("minVersion")) : "";
  if (r) {
    out.latest = cleanVersion(r.getString("latest"));
    out.url = r.getString("url");
    out.notes = r.getString("notes");
    out.published = r.getString("published");
    out.size = r.getInt("size");
    out.sha256 = r.getString("sha256");
  }
  if (parse(current)) {
    out.force = !!min && cmp(current, min) < 0;
    out.update = out.force || (!!out.latest && cmp(out.latest, current) > 0);
  }
  return out;
}

// Ambil rilis terbaru dari GitHub lalu simpan. Tidak pernah melempar galat. Mengembalikan { ok, ... } untuk log/tes.
function refresh(app) {
  const slug = repo();
  if (!slug) return { ok: false, reason: "INDRAA_GITHUB_REPO kosong" };
  let res;
  try {
    res = $http.send({
      url: "https://api.github.com/repos/" + slug + "/releases/latest",
      method: "GET",
      headers: { "Accept": "application/vnd.github+json", "User-Agent": "indraa-store-pocketbase", "X-GitHub-Api-Version": "2022-11-28" },
      timeout: 8,
    });
  } catch (x) {
    app.logger().warn("appversion: GitHub tidak terjangkau", "error", String(x));
    return { ok: false, reason: "tidak terjangkau" };
  }
  if (res.statusCode === 404) { app.logger().warn("appversion: belum ada rilis publik di " + slug + " (atau repo privat)"); return { ok: false, reason: "belum ada rilis" }; }
  if (res.statusCode !== 200) { app.logger().warn("appversion: GitHub membalas " + res.statusCode); return { ok: false, reason: "status " + res.statusCode }; }

  const j = res.json || {};
  const latest = cleanVersion(j.tag_name);
  if (!latest || j.draft === true || j.prerelease === true) {
    app.logger().warn("appversion: tag rilis tidak dikenali, abaikan", "tag", String(j.tag_name));
    return { ok: false, reason: "tag tidak valid" };
  }
  const assets = Array.isArray(j.assets) ? j.assets : [];
  let url = "", size = 0, sha256 = "";
  for (let i = 0; i < assets.length; i++) {
    const a = assets[i] || {};
    if (/\.apk$/i.test(String(a.name || "")) && APK_URL_RE.test(String(a.browser_download_url || "")) && String(a.browser_download_url).length <= 500) {
      url = a.browser_download_url;
      size = Number(a.size) > 0 && Number(a.size) < 2e9 ? Math.floor(Number(a.size)) : 0;
      const d = /^sha256:([0-9a-fA-F]{64})$/.exec(String(a.digest || "")); // GitHub mengisi digest otomatis untuk lampiran rilis
      sha256 = d ? d[1].toLowerCase() : "";
      break;
    }
  }
  const notes = String(j.body || "").replace(/\r/g, "").trim().slice(0, 2000);
  try {
    const r = row(app, true);
    r.set("latest", latest);
    r.set("url", url);
    r.set("size", size);
    r.set("sha256", sha256);
    r.set("notes", notes);
    r.set("published", String(j.published_at || "").slice(0, 40));
    r.set("checkedAt", Date.now());
    app.save(r);
  } catch (x) {
    app.logger().error("appversion: gagal menyimpan rilis", "error", String(x));
    return { ok: false, reason: "gagal simpan" };
  }
  return { ok: true, latest: latest, url: url };
}

module.exports = { parse, cmp, cleanVersion, view, refresh, repo, APK_URL_RE };
