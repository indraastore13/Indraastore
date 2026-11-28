import { request, send, setToken } from '@/core/api/http';
import type { PendingVerification, RegisterInput, User } from './types';

type Session = User & { token: string };

// Server membalas data user + token; token disimpan, user dikembalikan tanpa token.
async function startSession(s: Session): Promise<User> {
  const { token, ...user } = s;
  setToken(token);
  return user;
}

export const authApi = {
  login: async (email: string, password: string, captcha?: string) => startSession(await request<Session>('/auth/login', send('POST', { email, password, captcha }))),
  // Daftar TIDAK langsung masuk: server mengirim kode ke email, sesi baru diberikan setelah kode dimasukkan (verifyEmail).
  register: (p: RegisterInput) => request<PendingVerification>('/auth/register', send('POST', p)),
  verifyEmail: async (email: string, code: string, ticket: string) => startSession(await request<Session>('/auth/verify-email', send('POST', { email, code, ticket }))),
  resendCode: (email: string, ticket: string) => request<{ ok: true; wait: number }>('/auth/resend-code', send('POST', { email, ticket })),
  forgotPassword: (email: string, captcha?: string) => request<{ ok: true; wait: number }>('/auth/forgot', send('POST', { email, captcha })),
  resetPassword: (email: string, code: string, password: string) => request<{ ok: true }>('/auth/reset', send('POST', { email, code, password })),
  updateProfile: (p: { username: string; ingame: string }) => request<User>('/auth/profile', send('PATCH', p)),
  // Ganti password: server mencabut sesi lain dan memberi token baru untuk perangkat ini.
  changePassword: async (oldPassword: string, newPassword: string) => startSession(await request<Session>('/auth/change-password', send('POST', { oldPassword, newPassword }))),
  logout: async () => { setToken(null); await request<void>('/auth/logout', send('POST')).catch(() => undefined); },
  me: async () => {
    const u = await request<User | null>('/auth/me');
    if (!u) setToken(null); // token sudah kedaluwarsa / tidak valid
    return u;
  },
};
