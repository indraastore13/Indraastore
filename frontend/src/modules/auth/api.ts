import { request, send, setToken } from '@/core/api/http';
import type { RegisterInput, User } from './types';

type Session = User & { token: string };

// Server membalas data user + token; token disimpan, user dikembalikan tanpa token.
async function startSession(s: Session): Promise<User> {
  const { token, ...user } = s;
  setToken(token);
  return user;
}

export const authApi = {
  login: async (email: string, password: string) => startSession(await request<Session>('/auth/login', send('POST', { email, password }))),
  register: async (p: RegisterInput) => startSession(await request<Session>('/auth/register', send('POST', p))),
  logout: async () => { setToken(null); await request<void>('/auth/logout', send('POST')).catch(() => undefined); },
  me: async () => {
    const u = await request<User | null>('/auth/me');
    if (!u) setToken(null); // token sudah kedaluwarsa / tidak valid
    return u;
  },
};
