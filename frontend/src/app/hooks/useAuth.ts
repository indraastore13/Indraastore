import { useEffect, useState } from 'react';
import type { NoticeType, Page } from '@/core/types';
import { authApi } from '@/modules/auth/api';
import type { RegisterInput, User } from '@/modules/auth/types';
import { SAFE_NAME } from '@/modules/auth/validation';

export function useAuth(notify: (m: string, t?: NoticeType) => void, navigate: (p: Page) => void) {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => { authApi.me().then(setUser).catch(() => undefined); }, []);

  const login = async (email: string, password: string) => {
    if (!email || !password) { notify('Email dan password wajib diisi.', 'error'); return; }
    try { const u = await authApi.login(email, password); setUser(u); navigate('home'); notify(`Selamat datang, ${u.username}.`); }
    catch (e) { notify('Gagal masuk: ' + (e as Error).message, 'error'); }
  };

  const register = async (p: RegisterInput) => {
    if (!p.username || !p.email || !p.password || !p.ingame) { notify('Semua kolom wajib diisi.', 'error'); return; }
    if (p.password.length < 6) { notify('Password minimal 6 karakter.', 'error'); return; }
    if (!SAFE_NAME.test(p.username) || !SAFE_NAME.test(p.ingame)) { notify('Username hanya boleh huruf, angka, spasi, . _ - (2-32 karakter).', 'error'); return; }
    try { const u = await authApi.register(p); setUser(u); navigate('home'); notify('Akun berhasil dibuat. Selamat bergabung.'); }
    catch (e) { notify('Registrasi gagal: ' + (e as Error).message, 'error'); }
  };

  const logout = async () => {
    try { await authApi.logout(); } catch { /* sesi lokal tetap dibersihkan */ }
    setUser(null); navigate('home'); notify('Berhasil keluar.');
  };

  return { user, isAdmin: user?.role === 'admin', login, register, logout };
}
