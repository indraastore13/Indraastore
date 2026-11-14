import { request } from '@/core/api/http';

export interface PublicStats { completedOrders: number; soldAccounts: number; members: number; reviewCount: number; ratingAvg: number; }

// Endpoint publik (tanpa login): angka ringkas toko, semuanya dihitung dari data asli.
export const homeApi = {
  stats: () => request<PublicStats>('/stats'),
};
