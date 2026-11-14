import { useCallback } from 'react';
import type { NoticeType, Page } from '@/core/types';
import { ordersApi } from '@/modules/orders/api';
import type { Service } from '@/modules/services/types';
import type { Settings } from '@/modules/store/types';
import type { Creds } from '@/modules/orders/types';
import { orderWhatsAppUrl } from './whatsapp';

interface Args { items: Service[]; settings: Settings; notify: (m: string, t?: NoticeType) => void; navigate: (p: Page) => void; clear: () => void; }

export function useCheckout({ items, settings, notify, navigate, clear }: Args) {
  return useCallback(async (ingame: string, note: string, promo?: string, creds?: Creds) => {
    if (!settings.storeOpen) { notify('Toko sedang tutup, checkout tidak dapat dilakukan.', 'error'); return; }
    if (!items.length) { notify('Keranjang masih kosong.', 'error'); return; }
    const wa = window.open('', '_blank'); // dibuka lebih awal agar tidak diblokir popup blocker
    try {
      const created = await ordersApi.create(items.map(c => ({ serviceId: c.id, service: c.name, price: c.price })), ingame, note, promo, creds);
      const url = orderWhatsAppUrl(created, ingame, note, !!creds);
      if (wa) wa.location.href = url; else window.location.href = url;
      clear(); notify('Pesanan dibuat. Membuka WhatsApp untuk konfirmasi.');
      window.setTimeout(() => navigate('orders'), 500);
    } catch (e) { wa?.close(); notify('Gagal membuat pesanan: ' + (e as Error).message, 'error'); }
  }, [items, settings.storeOpen, notify, navigate, clear]);
}
