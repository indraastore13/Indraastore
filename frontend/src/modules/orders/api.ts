import { request, send } from '@/core/api/http';
import type { Order, OrderItemInput, Status } from './types';

// Server menetapkan kode (BJK-001, ...), tanggal, createdAtMs, dan status awal 'pending'.
export const ordersApi = {
  mine: () => request<Order[]>('/orders/mine'),
  all: () => request<Order[]>('/orders'),
  create: (items: OrderItemInput[], ingame: string, note: string, promo?: string) => request<Order[]>('/orders', send('POST', { items, ingame, note, ...(promo ? { promo } : {}) })),
  setStatus: (id: string, status: Status) => request<Order>(`/orders/${id}`, send('PATCH', { status })),
  remove: (id: string) => request<void>(`/orders/${id}`, send('DELETE')),
};
