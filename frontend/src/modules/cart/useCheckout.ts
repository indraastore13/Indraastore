import { useCallback } from 'react';
import type { NoticeType, Page } from '@/core/types';
import { ordersApi } from '@/modules/orders/api';
import type { Service } from '@/modules/services/types';
import type { Settings } from '@/modules/store/types';
import type { Creds } from '@/modules/orders/types';
import { SUPPORT_EMAIL } from '@/core/config';
import { orderEmailUrl } from './orderEmail';

interface Args { items: Service[]; settings: Settings; notify: (m: string, t?: NoticeType) => void; navigate: (p: Page) => void; clear: () => void; }

export function useCheckout({ items, settings, notify, navigate, clear }: Args) {
  return useCallback(async (ingame: string, note: string, promo?: string, creds?: Creds) => {
    if (!settings.storeOpen) { notify('Toko sedang tutup, checkout tidak dapat dilakukan.', 'error'); return; }
    if (!items.length) { notify('Keranjang masih kosong.', 'error'); return; }
    try {
      const created = await ordersApi.create(items.map(c => ({ serviceId: c.id, service: c.name, price: c.price })), ingame, note, promo, creds);
      const url = orderEmailUrl(created, ingame, note, !!creds);
      clear(); notify(`Pesanan dibuat. Konfirmasi lewat email ${SUPPORT_EMAIL} (aplikasi email akan terbuka).`);
      window.location.href = url; // membuka aplikasi email; tombol Email admin di halaman Pesanan jadi cadangan
      window.setTimeout(() => navigate('orders'), 500);
    } catch (e) { notify('Gagal membuat pesanan: ' + (e as Error).message, 'error'); }
  }, [items, settings.storeOpen, notify, navigate, clear]);
}
