import { mailUrl } from '@/core/lib/contact';
import { fmt } from '@/core/lib/format';
import { orderLabel } from '@/modules/orders/label';
import type { Order } from '@/modules/orders/types';

// Isi email konfirmasi TIDAK memuat password atau backup code; hanya penanda bahwa data akun sudah diisi di website.
export function orderEmailUrl(orders: Order[], ingame: string, note: string, credsSent = false): string {
  const total = orders.reduce((s, o) => s + o.price, 0);
  const lines = ['Halo Indraa Store, saya ingin konfirmasi pesanan berikut:', ''];
  orders.forEach(o => lines.push(`- ${orderLabel(o)} — ${fmt(o.price)} (ID: ${o.code || o.id})`));
  const saved = orders.reduce((s, o) => s + (o.discount || 0), 0);
  if (saved > 0) lines.push('', `Kode promo: ${orders[0].promoCode} (hemat ${fmt(saved)})`);
  lines.push('', `Total: ${fmt(total)}`, `Username Roblox: ${ingame}`);
  if (note) lines.push(`Catatan: ${note}`);
  if (credsSent) lines.push('Data akun sudah saya isi di situs web.');
  lines.push('', 'Mohon diproses. Terima kasih.');
  const codes = orders.slice(0, 3).map(o => o.code || o.id).join(', ') + (orders.length > 3 ? ', dll' : '');
  return mailUrl(`Konfirmasi pesanan ${codes}`, lines.join('\n'));
}
