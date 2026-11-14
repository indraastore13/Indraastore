import { request, send } from '@/core/api/http';
import type { Offer, OfferInput } from './types';

export const offersApi = {
  create: (o: OfferInput) => request<Offer>('/offers', send('POST', o)),
  mine: () => request<Offer[]>('/offers/mine'),
  all: () => request<Offer[]>('/offers'),
  // approve: akun tayang di halaman Akun dengan harga jual final (harga) | reject: pengajuan ditolak (adminNote = alasan)
  review: (id: string, p: { action: 'approve' | 'reject'; harga?: number; adminNote?: string }) => request<Offer>(`/offers/${id}`, send('PATCH', p)),
  remove: (id: string) => request<{ ok: true }>(`/offers/${id}`, send('DELETE')),
};
