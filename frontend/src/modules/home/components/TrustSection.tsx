import { useApp } from '@/core/context';
import { useCountUp } from '@/core/hooks/useCountUp';
import { usePoll } from '@/core/hooks/usePoll';
import { TRUST_POINTS } from '@/modules/help/content';
import { homeApi, type PublicStats } from '../api';

// Angka-angka di sini diambil dari data asli toko (/ib/stats). Bila belum ada datanya (mis. belum ada ulasan), kartunya tidak ditampilkan.
export default function TrustSection() {
  const { navigate } = useApp();
  const { data: s } = usePoll(homeApi.stats, null as PublicStats | null, [], 60000);
  const orders = useCountUp(s ? s.completedOrders : null);
  const sold = useCountUp(s ? s.soldAccounts : null);
  const members = useCountUp(s ? s.members : null);

  const facts: [string, string][] = [];
  if (s && s.completedOrders > 0) facts.push([(orders ?? 0).toLocaleString('id-ID'), 'Pesanan selesai']);
  if (s && s.soldAccounts > 0) facts.push([(sold ?? 0).toLocaleString('id-ID'), 'Akun terjual']);
  if (s && s.reviewCount > 0) facts.push([`${s.ratingAvg.toFixed(1)} / 5`, `Rata-rata dari ${s.reviewCount} ulasan`]);
  if (s && s.members > 0) facts.push([(members ?? 0).toLocaleString('id-ID'), 'Member terdaftar']);

  return (
    <div className="section">
      <h2 className="section-title">Kenapa Indraa Store</h2>
      {facts.length > 0 && (
        <div className="trust-facts">
          {facts.map(([n, l]) => <div className="trust-fact" key={l}><div className="trust-fact-num">{n}</div><div className="trust-fact-label">{l}</div></div>)}
        </div>
      )}
      <div className="trust-grid">
        {TRUST_POINTS.map(p => (
          <div className="trust-item" key={p.title}><div className="trust-item-title">{p.title}</div><div className="trust-item-text">{p.text}</div></div>
        ))}
      </div>
      <div className="trust-more"><button className="btn-link" onClick={() => navigate('help')}>Baca pertanyaan umum dan tips transaksi aman</button></div>
    </div>
  );
}
