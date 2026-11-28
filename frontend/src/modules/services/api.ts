import { request, send } from '@/core/api/http';
import type { Service } from './types';

export interface ServiceInput { name: string; price: number; category: string; sub: string; tag: string; badge: string; active?: boolean; }

// Daftar layanan ada di server (dikelola admin). list = yang tampil ke pembeli; listAll (admin) = termasuk yang disembunyikan.
export const servicesApi = {
  list: () => request<Service[]>('/services'),
  listAll: () => request<Service[]>('/services?all=1'),
  create: (s: ServiceInput) => request<Service>('/services', send('POST', s)),
  update: (id: number, s: Partial<ServiceInput>) => request<Service>(`/services/${id}`, send('PATCH', s)),
  remove: (id: number) => request<{ ok: true }>(`/services/${id}`, send('DELETE')),
};
