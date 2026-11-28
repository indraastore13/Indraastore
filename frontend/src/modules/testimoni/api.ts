import { request, send } from '@/core/api/http';
import type { Testimoni, TestimoniInput } from './types';

export const testimoniApi = {
  list: () => request<Testimoni[]>('/testimoni'),
  submit: (t: { layanan: string; rating: string; pesan: string; foto: string }) => request<Testimoni>('/testimoni', send('POST', t)),
  createByAdmin: (t: TestimoniInput) => request<Testimoni>('/testimoni/admin', send('POST', t)),
  update: (id: string, t: Partial<TestimoniInput>) => request<Testimoni>(`/testimoni/${id}`, send('PATCH', t)),
  // Penulis mengubah testimoninya sendiri (admin memakai update di atas).
  updateMine: (id: string, t: { layanan: string; rating: string; pesan: string; foto: string }) => request<Testimoni>(`/testimoni/${id}`, send('PATCH', t)),
  remove: (id: string) => request<void>(`/testimoni/${id}`, send('DELETE')),
};
