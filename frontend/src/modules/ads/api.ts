import { request, send } from '@/core/api/http';
import type { Ad, AdInput, PublicAd } from './types';

export const adsApi = {
  // Publik: iklan aktif yang sedang dalam rentang tanggal, sudah berurutan.
  list: () => request<{ ads: PublicAd[] }>('/ads'),
  // Admin
  all: () => request<Ad[]>('/ads/all'),
  create: (a: AdInput) => request<Ad>('/ads', send('POST', a)),
  update: (id: string, a: Partial<AdInput>) => request<Ad>(`/ads/${id}`, send('PATCH', a)),
  remove: (id: string) => request<{ ok: true }>(`/ads/${id}`, send('DELETE')),
};
