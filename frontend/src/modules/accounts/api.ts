import { request, send } from '@/core/api/http';
import type { Order } from '@/modules/orders/types';
import type { Account, AccountInput } from './types';

// reserve: harus atomik di server; gagal bila akun sudah direservasi/terjual. Berhasil = akun ditahan 15 menit DAN pesanan dibuat
// (order); memanggilnya lagi untuk akun milik sendiri mengembalikan pesanan yang sama, tanpa memperpanjang waktu.
export const accountsApi = {
  list: () => request<Account[]>('/accounts'),
  create: (a: AccountInput) => request<Account>('/accounts', send('POST', a)),
  update: (id: string, a: Partial<AccountInput>) => request<Account>(`/accounts/${id}`, send('PATCH', a)),
  remove: (id: string) => request<void>(`/accounts/${id}`, send('DELETE')),
  reserve: (id: string) => request<Account & { order?: Order }>(`/accounts/${id}/reserve`, send('POST')),
};
