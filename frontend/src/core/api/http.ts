import { DATABASE_CONFIG } from '@/core/config';

// Sesi memakai token (header Authorization), bukan cookie, karena frontend dan API beda domain.
const TOKEN_KEY = 'indraastore_token';

export const getToken = (): string | null => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};
export const setToken = (t: string | null): void => {
  try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch { /* penyimpanan diblokir: sesi hanya berlaku di tab ini */ }
};

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const base = DATABASE_CONFIG.apiBaseUrl;
  if (!base) throw new Error('Koneksi database belum dikonfigurasi. Atur apiBaseUrl di src/core/config.ts.');
  const headers: Record<string, string> = {};
  if (init?.body) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + path, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Permintaan gagal (${res.status})`);
  return data as T;
}

export const send = (method: string, body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });
