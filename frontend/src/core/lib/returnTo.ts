import type { Page } from '@/core/types';
import { PATHS } from '@/core/lib/routes';

// Mengingat halaman yang sedang dituju saat pengguna dialihkan ke halaman Masuk, supaya setelah login
// pengguna kembali ke sana (bukan selalu ke Beranda). Disimpan di sessionStorage dan kedaluwarsa dalam 30 menit.
const KEY = 'indraa-return-to';
const MAX_AGE_MS = 30 * 60 * 1000;

export function rememberReturnTo(page: Page): void {
  if (page === 'auth') return;
  try { sessionStorage.setItem(KEY, JSON.stringify({ page, at: Date.now() })); } catch { /* penyimpanan tidak tersedia: abaikan */ }
}

export function clearReturnTo(): void {
  try { sessionStorage.removeItem(KEY); } catch { /* abaikan */ }
}

// Mengambil sekaligus menghapus tujuan yang tersimpan. null bila tidak ada, sudah kedaluwarsa, atau tidak valid.
export function takeReturnTo(): Page | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { page?: string; at?: number };
    if (typeof v.page !== 'string' || typeof v.at !== 'number' || Date.now() - v.at > MAX_AGE_MS) return null;
    if (v.page === 'auth' || !Object.prototype.hasOwnProperty.call(PATHS, v.page)) return null;
    return v.page as Page;
  } catch { return null; }
}
