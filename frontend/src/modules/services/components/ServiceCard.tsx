import { fmtShort } from '@/core/lib/format';
import type { Service } from '../types';
import { subLabel } from '../data/categories';

const TIER: Record<string, string> = { mythical: 'Mythical', legendary: 'Legendary', rare: 'Rare' };

interface Props { s: Service; isFruit: boolean; storeOpen: boolean; onAdd: (id: number) => void; }

export default function ServiceCard({ s, isFruit, storeOpen, onAdd }: Props) {
  const soldOut = s.badge === 'Stok Habis';
  const badgeText = s.badge === 'Ready Stok' ? 'Stok Tersedia' : (s.badge || s.tag || subLabel(s.sub));
  const badgeCls = isFruit ? (soldOut ? 'svc-card-badge badge-habis' : 'svc-card-badge badge-ready') : 'svc-card-badge';
  return (
    <div className="svc-card">
      {TIER[s.sub] && <div className="svc-fruit-tier">{TIER[s.sub]}</div>}
      <div className={badgeCls}>{badgeText}</div>
      <div className="svc-card-name">{s.name}</div>
      <div className="svc-card-price">{fmtShort(s.price)}</div>
      <button className="svc-card-btn" disabled={!storeOpen || soldOut} onClick={() => onAdd(s.id)}>
        {!storeOpen ? 'Toko Tutup' : soldOut ? 'Stok Habis' : 'Pilih Produk'}
      </button>
    </div>
  );
}
