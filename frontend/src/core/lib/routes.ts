import type { Page } from '@/core/types';

// Setiap halaman punya alamat sendiri (/layanan, /akun, ...) supaya bisa dibagikan, di-bookmark, dan dibaca mesin pencari.
// Aplikasi tetap satu halaman (tanpa muat ulang); alamat diperbarui lewat History API.
export const PATHS: Record<Page, string> = {
  home: '/', services: '/layanan', accounts: '/akun', sell: '/jual-akun', testimoni: '/testimoni', help: '/bantuan', legal: '/syarat', download: '/aplikasi',
  orders: '/pesanan', cart: '/keranjang', profile: '/profil', auth: '/masuk', admin: '/admin',
};

const BY_PATH = new Map<string, Page>(Object.entries(PATHS).map(([page, path]) => [path, page as Page]));

// Alamat satu akun: /akun/<id>. Halamannya tetap daftar akun; detail akun dibuka sebagai dialog di atasnya.
const ACCOUNT_PATH = /^\/akun\/([A-Za-z0-9_-]{1,64})\/?$/;
export const accountIdFromPath = (pathname: string): string | null => ACCOUNT_PATH.exec(pathname)?.[1] ?? null;
export const accountPath = (id: string): string => `${PATHS.accounts}/${id}`;

export const pageFromPath = (pathname: string): Page => {
  if (ACCOUNT_PATH.test(pathname)) return 'accounts';
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return BY_PATH.get(clean.toLowerCase()) ?? 'home';
};
