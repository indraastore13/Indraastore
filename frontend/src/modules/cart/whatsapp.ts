import { fmt } from '@/core/lib/format';
import { waUrl } from '@/core/lib/whatsapp';
import type { Order } from '@/modules/orders/types';

export function orderWhatsAppUrl(orders: Order[], ingame: string, note: string, credsSent = false): string {
  const total = orders.reduce((s, o) => s + o.price, 0);
  const lines = ['Halo Indraa Store, saya ingin konfirmasi pesanan berikut:', ''];
  orders.forEach(o => lines.push(`- ${o.service} — ${fmt(o.price)} (ID: ${o.code || o.id})`));
  const saved = orders.reduce((s, o) => s + (o.discount || 0), 0);
  if (saved > 0) lines.push('', `Kode promo: ${orders[0].promoCode} (hemat ${fmt(saved)})`);
  lines.push('', `Total: ${fmt(total)}`, `Username In-Game: ${ingame}`);
  if (note) lines.push(`Catatan: ${note}`);
  if (credsSent) lines.push('Data akun sudah saya isi di website.');
  lines.push('', 'Mohon diproses. Terima kasih.');
  return waUrl(lines.join('\n'));
}
