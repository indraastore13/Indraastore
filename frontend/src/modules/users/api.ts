import { request, send } from '@/core/api/http';
import type { User } from '@/modules/auth/types';

export const usersApi = {
  list: () => request<User[]>('/users'),
  remove: (uid: string) => request<void>(`/users/${uid}`, send('DELETE')),
  // Blokir atau buka blokir. `note` hanya catatan internal admin (tidak dikirim ke pengguna).
  block: (uid: string, blocked: boolean, note = '') => request<User>(`/users/${uid}/block`, send('PATCH', { blocked, note })),
};
