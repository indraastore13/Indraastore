import { useEffect, useState } from 'react';
import { ApiError } from '@/core/api/http';
import type { NoticeType, Page } from '@/core/types';
import { authApi } from '@/modules/auth/api';
import { clearPending, savePending } from '@/modules/auth/pending';
import type { PendingVerification, RegisterInput, User } from '@/modules/auth/types';
import { SAFE_NAME } from '@/modules/auth/validation';

export type LoginResult = 'ok' | 'unverified' | 'error';

export function useAuth(notify: (m: string, t?: NoticeType) => void, navigate: (p: Page) => void) {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => { authApi.me().then(setUser).catch(() => undefined); }, []);

  const fail = (prefix: string, e: unknown) => notify(prefix + (e as Error).message, 'error');

  const login = async (email: string, password: string): Promise<LoginResult> => {
    if (!email || !password) { notify('Email dan password wajib diisi.', 'error'); return 'error'; }
    try { const u = await authApi.login(email, password); clearPending(); setUser(u); navigate('home'); notify(`Selamat datang, ${u.username}.`); return 'ok'; }
    catch (e) {
      fail('Gagal masuk: ', e);
      return e instanceof ApiError && e.data.needsVerify === true ? 'unverified' : 'error';
    }
  };

  // Daftar -> server mengirim kode ke email. Mengembalikan data "menunggu verifikasi", belum ada sesi.
  const register = async (p: RegisterInput): Promise<PendingVerification | null> => {
    if (!p.username || !p.email || !p.password || !p.ingame) { notify('Semua kolom wajib diisi.', 'error'); return null; }
    if (p.password.length < 6) { notify('Password minimal 6 karakter.', 'error'); return null; }
    if (!SAFE_NAME.test(p.username) || !SAFE_NAME.test(p.ingame)) { notify('Username hanya boleh huruf, angka, spasi, . _ - (2-32 karakter).', 'error'); return null; }
    try {
      const pending = await authApi.register(p);
      savePending(pending);
      notify('Kode verifikasi dikirim ke email Anda.');
      return pending;
    } catch (e) { fail('Registrasi gagal: ', e); return null; }
  };

  const verifyEmail = async (email: string, code: string, ticket: string): Promise<boolean> => {
    if (!/^\d{6}$/.test(code)) { notify('Masukkan kode 6 digit dari email.', 'error'); return false; }
    try {
      const u = await authApi.verifyEmail(email, code, ticket);
      clearPending(); setUser(u); navigate('home'); notify(`Email terverifikasi. Selamat datang, ${u.username}.`);
      return true;
    } catch (e) { fail('', e); return false; }
  };

  // Mengembalikan jeda (detik) sebelum boleh meminta lagi, atau null bila gagal.
  const resendCode = async (email: string, ticket: string): Promise<number | null> => {
    try { const r = await authApi.resendCode(email, ticket); notify('Kode baru dikirim ke email Anda.'); return r.wait; }
    catch (e) {
      fail('', e);
      return e instanceof ApiError && typeof e.data.wait === 'number' ? e.data.wait : null;
    }
  };

  const forgotPassword = async (email: string): Promise<number | null> => {
    if (!email) { notify('Email wajib diisi.', 'error'); return null; }
    try { const r = await authApi.forgotPassword(email); notify('Jika email terdaftar, kode reset password sudah dikirim.'); return r.wait; }
    catch (e) { fail('', e); return null; }
  };

  const resetPassword = async (email: string, code: string, password: string): Promise<boolean> => {
    if (!/^\d{6}$/.test(code)) { notify('Masukkan kode 6 digit dari email.', 'error'); return false; }
    if (password.length < 6) { notify('Password minimal 6 karakter.', 'error'); return false; }
    try { await authApi.resetPassword(email, code, password); notify('Password berhasil diganti. Silakan masuk.'); return true; }
    catch (e) { fail('', e); return false; }
  };

  const logout = async () => {
    try { await authApi.logout(); } catch { /* sesi lokal tetap dibersihkan */ }
    setUser(null); navigate('home'); notify('Berhasil keluar.');
  };

  return { user, isAdmin: user?.role === 'admin', login, register, verifyEmail, resendCode, forgotPassword, resetPassword, logout };
}
