import { request, send } from '@/core/api/http';
import type { Account, AccountInput } from './types';

// reserve: harus atomik di server; gagal bila akun sudah direservasi/terjual.
export const accountsApi = {
  list: () => request<Account[]>('/accounts'),
  create: (a: AccountInput) => request<Account>('/accounts', send('POST', a)),
  update: (id: string, a: Partial<AccountInput>) => request<Account>(`/accounts/${id}`, send('PATCH', a)),
  remove: (id: string) => request<void>(`/accounts/${id}`, send('DELETE')),
  reserve: (id: string) => request<Account>(`/accounts/${id}/reserve`, send('POST')),
};
