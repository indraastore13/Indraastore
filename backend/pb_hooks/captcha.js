// Verifikasi CAPTCHA (Cloudflare Turnstile). Dimuat dari DALAM handler dengan: const C = require(`${__hooks}/captcha.js`)
//
// Environment (di service pocketbase-joki):
//   INDRAA_TURNSTILE_SECRET  Secret key widget Turnstile. KOSONG = CAPTCHA mati (semua permintaan lolos),
//                            jadi frontend boleh dipasang dulu, lalu secret diisi paling akhir.
//
// Dipakai di: daftar, masuk, dan lupa password (endpoint yang bisa ditembak bot atau memicu email).
// Token Turnstile hanya berlaku sekali, jadi frontend meminta token baru untuk setiap percobaan.

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const MSG = "Verifikasi keamanan gagal. Tunggu kotak verifikasi selesai, lalu coba lagi.";

function secret() {
  try { return String($os.getenv("INDRAA_TURNSTILE_SECRET") || "").trim(); } catch (_) { return ""; }
}

function enabled() { return secret().length > 0; }

// Mengembalikan { ok: true } atau { ok: false, status, error }.
// Bila Cloudflare tidak bisa dihubungi dari server atau membalas galat server (5xx), permintaan DILOLOSKAN (dan dicatat di log):
// gangguan di sisi Cloudflare tidak boleh mengunci semua pengguna, dan penyerang tidak bisa memicu gangguan itu.
// Balasan non-200 lain (mis. 4xx) bukan gangguan: permintaan DITOLAK, supaya tidak ada celah "bikin verifikasi error lalu lolos".
function check(token) {
  const sec = secret();
  if (!sec) return { ok: true };

  const t = String(token === undefined || token === null ? "" : token).trim();
  if (!t || t.length > 2048) return { ok: false, status: 400, error: MSG };

  let res;
  try {
    res = $http.send({
      url: VERIFY_URL,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: sec, response: t }),
      timeout: 8,
    });
  } catch (x) {
    $app.logger().warn("captcha: siteverify tidak terjangkau, permintaan dilewatkan", "error", String(x));
    return { ok: true };
  }
  if (res.statusCode >= 500) {
    $app.logger().warn("captcha: siteverify membalas " + res.statusCode + ", permintaan dilewatkan");
    return { ok: true };
  }
  if (res.statusCode !== 200) {
    $app.logger().error("captcha: siteverify membalas " + res.statusCode + ", permintaan ditolak. Periksa INDRAA_TURNSTILE_SECRET.");
    return { ok: false, status: 400, error: MSG };
  }
  const j = res.json || {};
  if (j.success === true) return { ok: true };
  const codes = Array.isArray(j["error-codes"]) ? j["error-codes"].join(",") : "";
  // invalid-input-secret = secret salah di server: tampil di log supaya cepat ketahuan.
  if (codes.indexOf("invalid-input-secret") !== -1 || codes.indexOf("missing-input-secret") !== -1) {
    $app.logger().error("captcha: secret Turnstile ditolak Cloudflare (" + codes + "). Periksa INDRAA_TURNSTILE_SECRET.");
  }
  return { ok: false, status: 400, error: MSG };
}

module.exports = { MSG, enabled, check };
