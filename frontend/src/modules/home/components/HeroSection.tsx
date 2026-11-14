import { useApp } from '@/core/context';
import { useCountUp } from '@/core/hooks/useCountUp';
import { usePoll } from '@/core/hooks/usePoll';
import { homeApi } from '../api';

const STATIC_STATS: [string, string][] = [['99%', 'Rating Kepuasan'], ['24/7', 'Siap Melayani'], ['1 Min', 'Respon Cepat']];

export default function HeroSection() {
  const { user, navigate } = useApp();
  const { data: stats } = usePoll(homeApi.stats, null as { completedOrders: number } | null, [], 60000);
  const count = useCountUp(stats ? stats.completedOrders : null);
  const completed = count === null ? '—' : count.toLocaleString('id-ID');
  const items: [string, string][] = [[completed, 'Pesanan Selesai'], ...STATIC_STATS];
  return (
    <div className="hero">
      <div className="hero-inner">
        <h1>Layanan joki dan jual beli akun <span className="glow">Blox Fruits</span></h1>
        <p>Pilih layanan, kirim pesanan, lalu konfirmasi lewat WhatsApp.</p>
        <div className="hero-cta">
          <button className="btn-primary" onClick={() => navigate('services')}>Lihat Layanan</button>
          {!user && <button className="btn-secondary" onClick={() => navigate('auth')}>Masuk / Daftar</button>}
        </div>
        <div className="stats-row">
          {items.map(([n, l]) => <div className="stat-item" key={l}><div className="stat-num">{n}</div><div className="stat-label">{l}</div></div>)}
        </div>
      </div>
    </div>
  );
}
