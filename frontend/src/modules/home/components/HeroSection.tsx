import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { homeApi } from '../api';

const STATIC_STATS: [string, string][] = [['99%', 'Rating Kepuasan'], ['24/7', 'Siap Melayani'], ['1 Min', 'Respon Cepat']];

export default function HeroSection() {
  const { navigate } = useApp();
  const { data: stats } = usePoll(homeApi.stats, null as { completedOrders: number } | null, [], 60000);
  const completed = stats ? stats.completedOrders.toLocaleString('id-ID') : '—';
  const items: [string, string][] = [[completed, 'Pesanan Selesai'], ...STATIC_STATS];
  return (
    <div className="hero">
      <div className="hero-inner">
        <h1>Tingkatkan Akun <span className="glow">Blox Fruits Anda</span><br />Bersama <span className="gold">INDRAA STORE</span></h1>
        <p>Ingin meningkatkan akun atau mencari buah langka? Indraa Store menyediakan jasa joki terpercaya. Cepat, aman, dan bergaransi.</p>
        <div className="hero-cta">
          <button className="btn-primary" onClick={() => navigate('services')}>Lihat Layanan</button>
          <button className="btn-secondary" onClick={() => navigate('auth')}>Masuk / Daftar</button>
        </div>
        <div className="stats-row">
          {items.map(([n, l]) => <div className="stat-item" key={l}><div className="stat-num">{n}</div><div className="stat-label">{l}</div></div>)}
        </div>
      </div>
    </div>
  );
}
