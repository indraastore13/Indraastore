// Halaman yang boleh dituju iklan. Harus sama dengan PAGES di backend/pb_hooks/ads.js.
export type AdPage = 'services' | 'accounts' | 'sell' | 'testimoni' | 'help';
export const AD_PAGES: AdPage[] = ['services', 'accounts', 'sell', 'testimoni', 'help'];
export const AD_PAGE_LABEL: Record<AdPage, string> = { services: 'Layanan', accounts: 'Akun', sell: 'Jual Akun', testimoni: 'Testimoni', help: 'Bantuan' };

// none = tidak ke mana-mana, page = halaman di website, wa = WhatsApp dengan pesan sendiri.
export type AdTarget = 'none' | 'page' | 'wa';

// Bentuk publik (beranda): hanya iklan yang sedang tayang.
export interface PublicAd { id: string; title: string; image: string; target: AdTarget; page: AdPage | ''; waText: string; }

// Bentuk admin. Nilai 0 pada startsAt / expiresAt = tanpa tanggal. sort kecil tampil lebih dulu.
export interface Ad extends PublicAd { sort: number; active: boolean; startsAt: number; expiresAt: number; createdAtMs: number; }

export type AdInput = Omit<Ad, 'id' | 'createdAtMs'>;
