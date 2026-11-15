import { useApp } from '@/core/context';
import { useCountUp } from '@/core/hooks/useCountUp';
import { usePoll } from '@/core/hooks/usePoll';
import Icon, { type IconName } from '@/shared/components/Icons';
import { homeApi, type PublicStats } from '../api';

// Angka di hero diambil dari data asli toko (/ib/stats). Yang belum ada datanya (mis. belum ada ulasan) tidak ditampilkan.
export default function HeroSection() {
  const { user, navigate } = useApp();
  const { data: s } = usePoll(homeApi.stats, null as PublicStats | null, [], 60000);
  const orders = useCountUp(s ? s.completedOrders : null);
  const sold = useCountUp(s ? s.soldAccounts : null);

  const items: { icon: IconName; num: string; label: string }[] = [];
  if (s && s.completedOrders > 0) items.push({ icon: 'orders', num: (orders ?? 0).toLocaleString('id-ID'), label: 'Pesanan selesai' });
  if (s && s.reviewCount > 0) items.push({ icon: 'star', num: s.ratingAvg.toFixed(1).replace('.', ','), label: `${s.reviewCount} ulasan` });
  if (s && s.soldAccounts > 0) items.push({ icon: 'bag', num: (sold ?? 0).toLocaleString('id-ID'), label: 'Akun terjual' });

  return (
    <div className="hero">
      <div className="hero-inner">
        <h1>Layanan joki dan jual beli akun <span className="glow">Blox Fruits</span></h1>
        <p>Pilih layanan, kirim pesanan, lalu konfirmasi lewat email.</p>
        <div className="hero-cta">
          <button className="btn-primary" onClick={() => navigate('services')}>Lihat Layanan</button>
          {!user && <button className="btn-secondary" onClick={() => navigate('auth')}>Masuk / Daftar</button>}
        </div>
        {items.length > 0 && (
          <div className="stats-row">
            {items.map(i => (
              <div className="stat-item hero-stat" key={i.label}>
                <span className="ic-tile sm"><Icon name={i.icon} size={20} /></span>
                <div><div className="stat-num">{i.num}</div><div className="stat-label">{i.label}</div></div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
