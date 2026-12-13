import { useEffect, useState } from 'react';
import { ApiError, getToken } from '@/core/api/http';
import type { NoticeType, Page } from '@/core/types';
import { takeReturnTo } from '@/core/lib/returnTo';
import { unregisterPush } from '@/core/native/push';
import { authApi } from '@/modules/auth/api';
import { clearPending, savePending } from '@/modules/auth/pending';
import type { PendingVerification, RegisterInput, User } from '@/modules/auth/types';
import { SAFE_NAME } from '@/modules/auth/validation';

export type LoginResult = 'ok' | 'unverified' | 'error';

export function useAuth(notify: (m: string, t?: NoticeType) => void, navigate: (p: Page) => void) {
  const [user, setUser] = useState<User | null>(null);
  // ready = pemeriksaan sesi awal selesai. Dipakai agar halaman pribadi (mis. /pesanan dibuka langsung) tidak sempat
  // menampilkan form Masuk padahal pengguna sebenarnya masih login.
  const [ready, setReady] = useState(() => !getToken());
  useEffect(() => {
    if (!getToken()) return;
    authApi.me().then(setUser).catch(() => undefined).finally(() => setReady(true));
  }, []);

  const fail = (prefix: string, e: unknown) => notify(prefix + (e as Error).message, 'error');

  const login = async (email: string, password: string, captcha?: string): Promise<LoginResult> => {
    if (!email || !password) { notify('Email dan kata sandi wajib diisi.', 'error'); return 'error'; }
    try { const u = await authApi.login(email, password, captcha); clearPending(); setUser(u); navigate(takeReturnTo() ?? 'home'); notify(`Selamat datang, ${u.username}.`); return 'ok'; }
    catch (e) {
      fail('Gagal masuk: ', e);
      return e instanceof ApiError && e.data.needsVerify === true ? 'unverified' : 'error';
    }
  };

  // Daftar -> server mengirim kode ke email. Mengembalikan data "menunggu verifikasi", belum ada sesi.
  const register = async (p: RegisterInput): Promise<PendingVerification | null> => {
    if (!p.username || !p.email || !p.password || !p.ingame) { notify('Semua kolom wajib diisi.', 'error'); return null; }
    if (p.password.length < 8) { notify('Kata sandi minimal 8 karakter.', 'error'); return null; }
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
      clearPending(); setUser(u); navigate(takeReturnTo() ?? 'home'); notify(`Email terverifikasi. Selamat datang, ${u.username}.`);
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

  const forgotPassword = async (email: string, captcha?: string): Promise<number | null> => {
    if (!email) { notify('Email wajib diisi.', 'error'); return null; }
    try { const r = await authApi.forgotPassword(email, captcha); notify('Jika email terdaftar, kode reset kata sandi sudah dikirim.'); return r.wait; }
    catch (e) { fail('', e); return null; }
  };

  const resetPassword = async (email: string, code: string, password: string): Promise<boolean> => {
    if (!/^\d{6}$/.test(code)) { notify('Masukkan kode 6 digit dari email.', 'error'); return false; }
    if (password.length < 8) { notify('Kata sandi minimal 8 karakter.', 'error'); return false; }
    try { await authApi.resetPassword(email, code, password); notify('Kata sandi berhasil diganti. Silakan masuk.'); return true; }
    catch (e) { fail('', e); return false; }
  };

  const updateProfile = async (username: string, ingame: string): Promise<boolean> => {
    if (!SAFE_NAME.test(username) || !SAFE_NAME.test(ingame)) { notify('Username hanya boleh huruf, angka, spasi, . _ - (2-32 karakter).', 'error'); return false; }
    try { setUser(await authApi.updateProfile({ username, ingame })); notify('Profil berhasil disimpan.'); return true; }
    catch (e) { fail('', e); return false; }
  };

  const changePassword = async (oldPassword: string, newPassword: string): Promise<boolean> => {
    if (!oldPassword || !newPassword) { notify('Kata sandi lama dan baru wajib diisi.', 'error'); return false; }
    if (newPassword.length < 8) { notify('Kata sandi baru minimal 8 karakter.', 'error'); return false; }
    try { setUser(await authApi.changePassword(oldPassword, newPassword)); notify('Kata sandi diganti. Perangkat lain otomatis keluar.'); return true; }
    catch (e) { fail('', e); return false; }
  };

  const logout = async () => {
    await unregisterPush(); // selagi token sesi masih berlaku
    try { await authApi.logout(); } catch { /* sesi lokal tetap dibersihkan */ }
    setUser(null); navigate('home'); notify('Berhasil keluar.');
  };

  return { user, ready, isAdmin: user?.role === 'admin', login, register, verifyEmail, resendCode, forgotPassword, resetPassword, updateProfile, changePassword, logout };
}
