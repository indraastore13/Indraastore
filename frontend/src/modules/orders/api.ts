import { request, send } from '@/core/api/http';
import type { AdminCreds, Creds, Order, OrderItemInput, Status } from './types';

// Server menetapkan kode (BJK-001, ...), tanggal, createdAtMs, dan status awal 'pending'.
export const ordersApi = {
  mine: () => request<Order[]>('/orders/mine'),
  all: () => request<Order[]>('/orders'),
  create: (items: OrderItemInput[], ingame: string, note: string, promo?: string, creds?: Creds) => request<Order[]>('/orders', send('POST', { items, ingame, note, ...(promo ? { promo } : {}), ...(creds ? { creds } : {}) })),
  setStatus: (id: string, status: Status) => request<Order>(`/orders/${id}`, send('PATCH', { status })),
  remove: (id: string) => request<void>(`/orders/${id}`, send('DELETE')),
};

// Data akses akun joki: pelanggan hanya bisa MENGIRIM/memperbarui; hanya admin yang bisa membuka.
export const credsApi = {
  update: (checkoutId: string, creds: Creds) => request<{ ok: true }>(`/creds/${checkoutId}`, send('PUT', { creds })),
  reveal: (checkoutId: string) => request<AdminCreds>(`/admin/creds/${checkoutId}`),
};
