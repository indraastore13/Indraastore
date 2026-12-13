import { SITE_NAME, SITE_URL } from '@/core/config';
import { PATHS } from '@/core/lib/routes';
import type { Page } from '@/core/types';

interface Meta { title: string; description: string; index: boolean; }

// Judul + deskripsi per halaman. Halaman pribadi (masuk, keranjang, pesanan, profil, admin) diberi noindex.
const META: Record<Page, Meta> = {
  home: { title: 'Indraa Store | Joki dan Jual Beli Akun Blox Fruits', description: 'Layanan joki Blox Fruits, jual beli buah, dan akun Blox Fruits dengan harga jelas. Pesan lewat website, konfirmasi lewat WhatsApp, status pesanan bisa dipantau.', index: true },
  services: { title: 'Layanan Joki dan Buah Blox Fruits | Indraa Store', description: 'Daftar layanan joki level, raid, dan buah Blox Fruits lengkap dengan harga. Pilih layanan, tambahkan ke keranjang, lalu konfirmasi lewat WhatsApp.', index: true },
  accounts: { title: 'Akun Blox Fruits Dijual | Indraa Store', description: 'Akun Blox Fruits siap beli: level, buah permanent, gamepass, dan item tercantum jelas. Akun direservasi sementara saat Anda menghubungi admin.', index: true },
  sell: { title: 'Jual Akun Blox Fruits | Indraa Store', description: 'Punya akun Blox Fruits yang ingin dijual? Ajukan lewat form, admin menilai dan menghubungi Anda lewat WhatsApp.', index: true },
  testimoni: { title: 'Testimoni Pelanggan | Indraa Store', description: 'Ulasan asli dari pelanggan Indraa Store. Ulasan dari pembeli yang pesanannya sudah selesai diberi tanda pembelian terverifikasi.', index: true },
  help: { title: 'Bantuan dan Pertanyaan Umum | Indraa Store', description: 'Cara pesan, cara kerja reservasi akun, pembatalan pesanan, dan tips bertransaksi aman di Indraa Store.', index: true },
  legal: { title: 'Syarat dan Kebijakan Privasi | Indraa Store', description: 'Syarat layanan dan kebijakan privasi Indraa Store, termasuk cara data akun joki disimpan dan dihapus.', index: true },
  download: { title: 'Download Aplikasi Android | Indraa Store', description: 'Download aplikasi Android Indraa Store (APK) untuk memesan joki Blox Fruits dan memantau status pesanan dengan notifikasi.', index: true },
  orders: { title: 'Pesanan Saya | Indraa Store', description: 'Pantau status pesanan Anda.', index: false },
  cart: { title: 'Keranjang | Indraa Store', description: 'Periksa pesanan sebelum checkout.', index: false },
  profile: { title: 'Profil Saya | Indraa Store', description: 'Kelola profil dan password akun Anda.', index: false },
  auth: { title: 'Masuk atau Daftar | Indraa Store', description: 'Masuk atau daftar akun Indraa Store.', index: false },
  admin: { title: 'Admin | Indraa Store', description: 'Panel admin.', index: false },
};

function upsert(selector: string, create: () => HTMLElement, set: (el: HTMLElement) => void) {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) { el = create(); document.head.appendChild(el); }
  set(el);
}
const metaTag = (attr: 'name' | 'property', key: string, content: string) =>
  upsert(`meta[${attr}="${key}"]`, () => { const m = document.createElement('meta'); m.setAttribute(attr, key); return m; }, el => el.setAttribute('content', content));

// Dipanggil tiap halaman berganti: memperbarui judul tab, deskripsi, canonical, robots, dan tag Open Graph.
export function applySeo(page: Page): void {
  const m = META[page];
  const url = SITE_URL + PATHS[page];
  document.title = m.title;
  metaTag('name', 'description', m.description);
  metaTag('name', 'robots', m.index ? 'index, follow' : 'noindex, nofollow');
  metaTag('property', 'og:title', m.title);
  metaTag('property', 'og:description', m.description);
  metaTag('property', 'og:url', url);
  metaTag('property', 'og:site_name', SITE_NAME);
  metaTag('name', 'twitter:title', m.title);
  metaTag('name', 'twitter:description', m.description);
  upsert('link[rel="canonical"]', () => { const l = document.createElement('link'); l.rel = 'canonical'; return l; }, el => el.setAttribute('href', url));
}

// Data terstruktur tambahan yang ditambahkan oleh halaman tertentu (mis. FAQ). Mengembalikan fungsi pembersih.
export function addJsonLd(id: string, data: unknown): () => void {
  const el = document.createElement('script');
  el.type = 'application/ld+json';
  el.id = `ld-${id}`;
  el.textContent = JSON.stringify(data);
  document.head.appendChild(el);
  return () => el.remove();
}
