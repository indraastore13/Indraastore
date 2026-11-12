import { request } from '@/core/api/http';

export interface PublicStats { completedOrders: number; }

// Endpoint publik (tanpa login): jumlah pesanan berstatus 'done'.
export const homeApi = {
  stats: () => request<PublicStats>('/stats'),
};
