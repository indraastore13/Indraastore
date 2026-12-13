import { useApp } from '@/core/context';
import { fmtShort } from '@/core/lib/format';

export default function HeroSection() {
  const { user, navigate, services } = useApp();
  const prices = services.filter(s => s.badge !== 'Stok Habis' && s.price > 0).map(s => s.price);
  const min = prices.length ? Math.min(...prices) : 0;

  return (
    <div className="hero">
      <div className="hero-inner">
        <h1>Layanan joki dan jual beli akun <span className="glow">Blox Fruits</span></h1>
        <p>Pilih layanan, kirim pesanan, lalu konfirmasi lewat WhatsApp.</p>
        <div className="hero-cta">
          <button className="btn-primary" onClick={() => navigate('services')}>Lihat Layanan</button>
          {!user && <button className="btn-link hero-login" onClick={() => navigate('auth')}>Masuk atau daftar</button>}
        </div>
        {min > 0 && <p className="hero-from">Layanan mulai dari <b>{fmtShort(min)}</b></p>}
      </div>
    </div>
  );
}
