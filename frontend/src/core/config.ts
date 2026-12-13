// Konfigurasi aplikasi. Tidak ada kunci rahasia di file ini.
// GANTI alamat di bawah dengan alamat publik PocketBase Anda (HTTPS, tanpa garis miring di akhir).
const API_ORIGIN = 'https://api.indraastore.my.id';

export const DATABASE_CONFIG = {
  apiBaseUrl: API_ORIGIN + '/ib' as string,
};

export const STORAGE_CONFIG = {
  uploadUrl: API_ORIGIN + '/ib/upload' as string, // POST multipart "file" -> { "url": "https://..." }
};

// CAPTCHA Cloudflare Turnstile: SITE KEY (publik, aman di sini). Kosong = CAPTCHA mati.
// Secret key-nya TIDAK ditaruh di sini, melainkan di server (INDRAA_TURNSTILE_SECRET). Lihat docs/CAPTCHA.md.
export const TURNSTILE_SITE_KEY: string = '0x4AAAAAAGWnKb4XROhEtR4n';

// Email resmi toko untuk bantuan dan konfirmasi pesanan (BUKAN email login admin di atas).
export const SUPPORT_EMAIL = 'Indraastore70@gmail.com';
// Nomor WhatsApp resmi toko untuk checkout dan konfirmasi pesanan. Format internasional, angka saja (tanpa + atau spasi).
export const SUPPORT_WA = '62895321940805';

// Alamat publik website (dipakai untuk SEO: canonical, sitemap, data terstruktur). Tanpa garis miring di akhir.
export const SITE_URL = 'https://www.indraastore.my.id';
export const SITE_NAME = 'Indraa Store';

// Aplikasi Android (APK) yang diunduh dari halaman /aplikasi. Letakkan file di frontend/public/downloads/indraa-store.apk,
// lalu jalankan `npm run apk-info` agar versi, ukuran, dan SHA-256 di halaman ikut diperbarui.
// Bisa juga diarahkan ke alamat lain (mis. GitHub Releases) dengan mengganti APP_APK_URL.
export const APP_APK_URL = '/downloads/indraa-store.apk';
export const APP_APK_FILENAME = 'indraa-store.apk';
export const APP_MIN_ANDROID = '7.0'; // sesuai minSdkVersion 24 di android/variables.gradle
