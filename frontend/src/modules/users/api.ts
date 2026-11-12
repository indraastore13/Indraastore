import { request, send } from '@/core/api/http';
import type { User } from '@/modules/auth/types';

export const usersApi = {
  list: () => request<User[]>('/users'),
  remove: (uid: string) => request<void>(`/users/${uid}`, send('DELETE')),
};
