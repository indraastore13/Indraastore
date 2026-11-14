import type { PendingVerification } from './types';

// Pendaftaran yang menunggu kode disimpan di sessionStorage (hilang saat tab ditutup) supaya
// tidak hilang kalau halaman ter-refresh atau pengguna sempat pindah menu. Ticket ini TIDAK cukup
// untuk masuk: tetap perlu kode 6 digit dari email.
const KEY = 'indraastore_pending_verify';

export function loadPending(): PendingVerification | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    return v && typeof v.email === 'string' && typeof v.ticket === 'string' ? { email: v.email, ticket: v.ticket, wait: 0 } : null;
  } catch { return null; }
}
export function savePending(p: PendingVerification): void {
  try { sessionStorage.setItem(KEY, JSON.stringify({ email: p.email, ticket: p.ticket })); } catch { /* penyimpanan diblokir: tetap jalan di memori */ }
}
export function clearPending(): void {
  try { sessionStorage.removeItem(KEY); } catch { /* abaikan */ }
}
