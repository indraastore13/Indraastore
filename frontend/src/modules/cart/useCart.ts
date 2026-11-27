import { useCallback, useEffect, useState } from 'react';
import type { NoticeType, Page } from '@/core/types';
import type { User } from '@/modules/auth/types';
import { QTY_MAX, allowsQty } from '@/modules/services/data/qty';
import type { Service } from '@/modules/services/types';
import type { Settings } from '@/modules/store/types';

interface Args { user: User | null; services: Service[]; settings: Settings; notify: (m: string, t?: NoticeType) => void; navigate: (p: Page) => void; }

/** Satu baris di keranjang: layanan beserta jumlahnya. Harga di sini hanya untuk tampilan; server menghitung ulang saat pesanan dibuat. */
export type CartItem = Service & { qty: number };
interface Line { id: number; qty: number }

// Layanan yang tidak boleh lebih dari 1x selalu bernilai 1; sisanya dibatasi 1..QTY_MAX.
const clampQty = (svc: Service, q: number): number => (allowsQty(svc.category) ? Math.min(QTY_MAX, Math.max(1, Math.floor(q) || 1)) : 1);

// Keranjang lama menyimpan daftar id saja ([3, 7]); format baru [{id, qty}]. Keduanya dibaca.
function readLines(raw: unknown): Line[] {
  if (!Array.isArray(raw)) return [];
  const out: Line[] = [];
  raw.forEach(v => {
    const id = typeof v === 'number' ? v : Number((v as Line | null)?.id);
    const qty = typeof v === 'number' ? 1 : Number((v as Line | null)?.qty) || 1;
    if (Number.isFinite(id) && id > 0 && !out.some(l => l.id === id)) out.push({ id, qty });
  });
  return out;
}

// Keranjang disimpan per pengguna di localStorage.
export function useCart({ user, services, settings, notify, navigate }: Args) {
  const [lines, setLines] = useState<Line[]>([]);
  const key = user ? `indraastore_cart_${user.uid}` : null;

  useEffect(() => {
    if (!key) { setLines([]); return; }
    try { setLines(readLines(JSON.parse(localStorage.getItem(key) || '[]'))); } catch { setLines([]); }
  }, [key]);
  useEffect(() => { if (key) localStorage.setItem(key, JSON.stringify(lines)); }, [key, lines]);

  const items: CartItem[] = [];
  lines.forEach(l => {
    const svc = services.find(s => s.id === l.id);
    if (svc && svc.badge !== 'Stok Habis') items.push({ ...svc, qty: clampQty(svc, l.qty) });
  });

  const add = useCallback((id: number, qty = 1) => {
    const svc = services.find(s => s.id === id);
    if (!svc) return;
    if (!user) { notify('Silakan masuk terlebih dahulu untuk memesan.', 'error'); navigate('auth'); return; }
    if (!settings.storeOpen) { notify('Toko sedang tutup.', 'error'); return; }
    if (svc.badge === 'Stok Habis') { notify('Stok sedang habis.', 'error'); return; }
    const existing = lines.find(l => l.id === id);
    if (existing) {
      if (!allowsQty(svc.category)) { notify('Layanan sudah ada di keranjang.'); return; }
      const next = clampQty(svc, existing.qty + qty);
      if (next === existing.qty) { notify(`Jumlah maksimal ${QTY_MAX} per layanan.`, 'error'); return; }
      setLines(lines.map(l => (l.id === id ? { ...l, qty: next } : l)));
      notify(`${svc.name}: jumlah di keranjang menjadi ${next}.`);
      return;
    }
    setLines([...lines, { id, qty: clampQty(svc, qty) }]);
    notify(`${svc.name} ditambahkan ke keranjang.`);
  }, [services, user, settings.storeOpen, lines, notify, navigate]);

  const setQty = useCallback((id: number, qty: number) => {
    const svc = services.find(s => s.id === id);
    if (!svc) return;
    setLines(cur => cur.map(l => (l.id === id ? { ...l, qty: clampQty(svc, qty) } : l)));
  }, [services]);

  const remove = useCallback((id: number) => setLines(cur => cur.filter(l => l.id !== id)), []);
  const clear = useCallback(() => setLines([]), []);
  return { items, count: items.length, add, setQty, remove, clear };
}
