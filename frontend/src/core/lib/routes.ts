import type { Page } from '@/core/types';

// Setiap halaman punya alamat sendiri (/layanan, /akun, ...) supaya bisa dibagikan, di-bookmark, dan dibaca mesin pencari.
// Aplikasi tetap satu halaman (tanpa muat ulang); alamat diperbarui lewat History API.
export const PATHS: Record<Page, string> = {
  home: '/', services: '/layanan', accounts: '/akun', sell: '/jual-akun', testimoni: '/testimoni', help: '/bantuan', legal: '/syarat',
  orders: '/pesanan', cart: '/keranjang', profile: '/profil', auth: '/masuk', admin: '/admin',
};

const BY_PATH = new Map<string, Page>(Object.entries(PATHS).map(([page, path]) => [path, page as Page]));

export const pageFromPath = (pathname: string): Page => {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return BY_PATH.get(clean.toLowerCase()) ?? 'home';
};
