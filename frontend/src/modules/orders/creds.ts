import type { Creds } from './types';

export const emptyCreds = (): Creds => ({ username: '', password: '', codes: ['', ''] });

// Cerminan aturan server (backend/pb_hooks/creds.js). Server tetap memeriksa ulang.
export function credsError(c: Creds): string {
  if (!/^[A-Za-z0-9_]{3,20}$/.test(c.username.trim())) return 'Username Roblox tidak valid (3-20 karakter: huruf, angka, garis bawah).';
  if (c.password.length < 6 || c.password.length > 128) return 'Kata sandi Roblox harus 6-128 karakter.';
  const codes = c.codes.map(x => x.trim());
  for (let i = 0; i < 2; i++) if (!/^[A-Za-z0-9 \-]{4,32}$/.test(codes[i])) return `Backup code ${i + 1} belum diisi atau tidak valid.`;
  if (codes[0].toLowerCase() === codes[1].toLowerCase()) return 'Kedua backup code tidak boleh sama.';
  return '';
}

export const cleanCreds = (c: Creds): Creds => ({ username: c.username.trim(), password: c.password, codes: [c.codes[0].trim(), c.codes[1].trim()] });
