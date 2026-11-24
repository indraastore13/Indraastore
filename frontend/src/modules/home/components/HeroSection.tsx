import { useApp } from '@/core/context';

export default function HeroSection() {
  const { user, navigate } = useApp();

  return (
    <div className="hero">
      <div className="hero-inner">
        <h1>Layanan joki dan jual beli akun <span className="glow">Blox Fruits</span></h1>
        <p>Pilih layanan, kirim pesanan, lalu konfirmasi lewat WhatsApp.</p>
        <div className="hero-cta">
          <button className="btn-primary" onClick={() => navigate('services')}>Lihat Layanan</button>
          {!user && <button className="btn-secondary" onClick={() => navigate('auth')}>Masuk / Daftar</button>}
        </div>
      </div>
    </div>
  );
}
