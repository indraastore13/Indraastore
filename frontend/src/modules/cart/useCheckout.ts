import { useCallback } from 'react';
import type { NoticeType, Page } from '@/core/types';
import { ordersApi } from '@/modules/orders/api';
import type { Service } from '@/modules/services/types';
import type { Settings } from '@/modules/store/types';
import type { Creds } from '@/modules/orders/types';
import { orderWaUrl } from './orderWa';

interface Args { items: Service[]; settings: Settings; notify: (m: string, t?: NoticeType) => void; navigate: (p: Page) => void; clear: () => void; }

export function useCheckout({ items, settings, notify, navigate, clear }: Args) {
  return useCallback(async (ingame: string, note: string, promo?: string, creds?: Creds) => {
    if (!settings.storeOpen) { notify('Toko sedang tutup, checkout tidak dapat dilakukan.', 'error'); return; }
    if (!items.length) { notify('Keranjang masih kosong.', 'error'); return; }
    try {
      const created = await ordersApi.create(items.map(c => ({ serviceId: c.id, service: c.name, price: c.price })), ingame, note, promo, creds);
      const url = orderWaUrl(created, ingame, note, !!creds);
      clear(); notify('Pesanan dibuat. Lanjutkan konfirmasi lewat WhatsApp (aplikasi WhatsApp akan terbuka).');
      window.location.href = url; // membuka WhatsApp; tombol WhatsApp admin di halaman Pesanan jadi cadangan
      window.setTimeout(() => navigate('orders'), 500);
    } catch (e) { notify('Gagal membuat pesanan: ' + (e as Error).message, 'error'); }
  }, [items, settings.storeOpen, notify, navigate, clear]);
}
