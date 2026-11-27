import { request, send } from '@/core/api/http';
import type { FeaturedPromo, Promo, PromoCheck, PromoInput } from './types';

export const promoApi = {
  // Pembeli: pratinjau potongan. Potongan sebenarnya dihitung ulang server saat pesanan dibuat.
  check: (code: string, items: { serviceId: number; qty: number }[]) => request<PromoCheck>('/promo/check', send('POST', { code, items })),
  // Publik: promo yang dicentang "Tampilkan di beranda" (null bila tidak ada).
  featured: () => request<{ promo: FeaturedPromo | null }>('/promo/featured'),
  // Admin
  list: () => request<Promo[]>('/promos'),
  create: (p: PromoInput) => request<Promo>('/promos', send('POST', p)),
  // Kode tidak bisa diubah setelah dibuat.
  update: (id: string, p: Omit<PromoInput, 'code'>) => request<Promo>(`/promos/${id}`, send('PATCH', p)),
  remove: (id: string) => request<{ ok: true }>(`/promos/${id}`, send('DELETE')),
};
