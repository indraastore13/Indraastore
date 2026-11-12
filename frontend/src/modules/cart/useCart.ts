import { useCallback, useEffect, useState } from 'react';
import type { NoticeType, Page } from '@/core/types';
import type { User } from '@/modules/auth/types';
import type { Service } from '@/modules/services/types';
import type { Settings } from '@/modules/store/types';

interface Args { user: User | null; services: Service[]; settings: Settings; notify: (m: string, t?: NoticeType) => void; navigate: (p: Page) => void; }

// Keranjang disimpan per pengguna di localStorage.
export function useCart({ user, services, settings, notify, navigate }: Args) {
  const [ids, setIds] = useState<number[]>([]);
  const key = user ? `indraastore_cart_${user.uid}` : null;

  useEffect(() => {
    if (!key) { setIds([]); return; }
    try { const raw = JSON.parse(localStorage.getItem(key) || '[]') as number[]; setIds(Array.isArray(raw) ? raw : []); } catch { setIds([]); }
  }, [key]);
  useEffect(() => { if (key) localStorage.setItem(key, JSON.stringify(ids)); }, [key, ids]);

  const items = ids.map(id => services.find(s => s.id === id)).filter((s): s is Service => !!s && s.badge !== 'Stok Habis');

  const add = useCallback((id: number) => {
    const svc = services.find(s => s.id === id);
    if (!svc) return;
    if (!user) { notify('Silakan masuk terlebih dahulu untuk memesan.', 'error'); navigate('auth'); return; }
    if (!settings.storeOpen) { notify('Toko sedang tutup.', 'error'); return; }
    if (svc.badge === 'Stok Habis') { notify('Stok sedang habis.', 'error'); return; }
    if (ids.includes(id)) { notify('Layanan sudah ada di keranjang.'); return; }
    setIds([...ids, id]);
    notify(`${svc.name} ditambahkan ke keranjang.`);
  }, [services, user, settings.storeOpen, ids, notify, navigate]);

  const remove = useCallback((id: number) => setIds(cur => cur.filter(i => i !== id)), []);
  const clear = useCallback(() => setIds([]), []);
  return { items, count: items.length, add, remove, clear };
}
