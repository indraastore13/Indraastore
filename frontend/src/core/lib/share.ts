import { SITE_URL } from '@/core/config';
import { accountPath } from '@/core/lib/routes';

// Alamat publik satu akun. Memakai SITE_URL (bukan location.origin) supaya link yang dibagikan dari aplikasi Android
// tetap alamat website, bukan alamat internal aplikasi.
export const accountShareUrl = (id: string): string => SITE_URL + accountPath(id);

// Menyalin teks ke clipboard. Mencoba API modern dulu, lalu cara lama untuk browser/WebView yang menolaknya.
export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* lanjut ke cara lama */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

// Membuka lembar bagikan bawaan perangkat bila ada (HP). Bila tidak ada, link disalin ke clipboard.
export async function shareLink(data: { title: string; text: string; url: string }): Promise<ShareResult> {
  if (typeof navigator.share === 'function') {
    try { await navigator.share(data); return 'shared'; }
    catch (e) { if ((e as DOMException).name === 'AbortError') return 'cancelled'; /* gagal selain dibatalkan: coba salin */ }
  }
  return (await copyText(data.url)) ? 'copied' : 'failed';
}
