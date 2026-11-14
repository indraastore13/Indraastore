import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { homeApi } from '../api';

export default function HeroSection() {
  const { user, navigate } = useApp();
  const { data: stats } = usePoll(homeApi.stats, null as { completedOrders: number } | null, [], 60000);
  return (
    <div className="hero">
      <div className="hero-inner">
        <h1>Layanan joki dan jual beli akun Blox Fruits</h1>
        <p>Pilih layanan, kirim pesanan, lalu konfirmasi lewat WhatsApp.</p>
        <div className="hero-cta">
          <button className="btn-primary" onClick={() => navigate('services')}>Lihat Layanan</button>
          {!user && <button className="btn-secondary" onClick={() => navigate('auth')}>Masuk / Daftar</button>}
        </div>
        {stats && <div className="hero-stat"><strong>{stats.completedOrders.toLocaleString('id-ID')}</strong> pesanan selesai</div>}
      </div>
    </div>
  );
}
