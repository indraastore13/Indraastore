// Konfigurasi aplikasi. Tidak ada kunci rahasia di file ini.
// GANTI alamat di bawah dengan alamat publik PocketBase Anda (HTTPS, tanpa garis miring di akhir).
const API_ORIGIN = 'https://api.indraastore.my.id';

export const DATABASE_CONFIG = {
  apiBaseUrl: API_ORIGIN + '/ib' as string,
};

export const STORAGE_CONFIG = {
  uploadUrl: API_ORIGIN + '/ib/upload' as string, // POST multipart "file" -> { "url": "https://..." }
};

export const ADMIN_EMAILS: string[] = ['indraastore13@gmail.com'];
// Email resmi toko untuk bantuan dan konfirmasi pesanan (BUKAN email login admin di atas).
export const SUPPORT_EMAIL = 'Indraastore70@gmail.com';
// Nomor WhatsApp resmi toko untuk checkout dan konfirmasi pesanan. Format internasional, angka saja (tanpa + atau spasi).
export const SUPPORT_WA = '62895321940805';

// Alamat publik website (dipakai untuk SEO: canonical, sitemap, data terstruktur). Tanpa garis miring di akhir.
export const SITE_URL = 'https://www.indraastore.my.id';
export const SITE_NAME = 'Indraa Store';
