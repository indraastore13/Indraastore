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
export const WHATSAPP_NUMBER = '62895321940805';

// Alamat publik website (dipakai untuk SEO: canonical, sitemap, data terstruktur). Tanpa garis miring di akhir.
export const SITE_URL = 'https://indraastore.my.id';
export const SITE_NAME = 'Indraa Store';
