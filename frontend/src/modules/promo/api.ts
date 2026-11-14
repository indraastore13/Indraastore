import { request, send } from '@/core/api/http';
import type { Promo, PromoCheck, PromoInput } from './types';

export const promoApi = {
  // Pembeli: pratinjau potongan. Potongan sebenarnya dihitung ulang server saat pesanan dibuat.
  check: (code: string, items: { serviceId: number }[]) => request<PromoCheck>('/promo/check', send('POST', { code, items })),
  // Admin
  list: () => request<Promo[]>('/promos'),
  create: (p: PromoInput) => request<Promo>('/promos', send('POST', p)),
  // Kode tidak bisa diubah setelah dibuat.
  update: (id: string, p: Omit<PromoInput, 'code'>) => request<Promo>(`/promos/${id}`, send('PATCH', p)),
  remove: (id: string) => request<{ ok: true }>(`/promos/${id}`, send('DELETE')),
};
