import { useState } from 'react';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { fmt } from '@/core/lib/format';
import { promoApi } from '@/modules/promo/api';
import type { FeaturedPromo } from '@/modules/promo/types';
import Icon from '@/shared/components/Icons';

const KEY = 'indraa-promo-closed';
const wasClosed = (code: string) => { try { return sessionStorage.getItem(KEY) === code; } catch { return false; } };
const rememberClosed = (code: string) => { try { sessionStorage.setItem(KEY, code); } catch { /* abaikan */ } };

const title = (p: FeaturedPromo) =>
  p.type === 'percent' ? `Diskon ${p.value}%${p.maxDiscount > 0 ? `, maks. ${fmt(p.maxDiscount)}` : ''}` : `Potongan ${fmt(p.value)}`;
const sub = (p: FeaturedPromo) => [
  p.minTotal > 0 ? `Min. belanja ${fmt(p.minTotal)}` : '',
  p.expiresAt > 0 ? `sampai ${new Date(p.expiresAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}` : '',
].filter(Boolean).join(' · ');

// Banner promo di beranda. Hanya muncul bila admin mencentang "Tampilkan di beranda" pada kode yang masih berlaku.
// Pengunjung bisa menutupnya; pilihan itu diingat selama tab terbuka, dan banner muncul lagi di kunjungan berikutnya.
export default function PromoBanner() {
  const { notify } = useApp();
  const { data } = usePoll(promoApi.featured, { promo: null } as { promo: FeaturedPromo | null }, [], 300000);
  const [copied, setCopied] = useState(false);
  const [closed, setClosed] = useState<string | null>(null);
  const p = data.promo;
  if (!p || closed === p.code || wasClosed(p.code)) return null;
  const close = () => { rememberClosed(p.code); setClosed(p.code); };

  const copy = async () => {
    try { await navigator.clipboard.writeText(p.code); setCopied(true); window.setTimeout(() => setCopied(false), 1600); }
    catch { notify(`Kode promo: ${p.code}`); }
  };
  return (
    <div className="promo-banner">
      <div className="promo-banner-in">
        <span className="ic-tile sm"><Icon name="tag" size={20} /></span>
        <div className="promo-banner-text"><b>{title(p)}</b>{sub(p) && <span>{sub(p)}</span>}</div>
        <span className="promo-banner-code">{p.code}</span>
        <button className="action-btn action-btn-pri" onClick={() => void copy()}>{copied ? 'Tersalin' : 'Salin kode'}</button>
        <button className="promo-close" type="button" aria-label="Tutup banner promo" onClick={close}>×</button>
      </div>
    </div>
  );
}
