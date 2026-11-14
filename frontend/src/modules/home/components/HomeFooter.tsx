import { useApp } from '@/core/context';

export default function HomeFooter() {
  const { navigate } = useApp();
  return (
    <div className="footer">
      <div className="footer-links">
        <button className="btn-link" onClick={() => navigate('help')}>Bantuan</button>
        <button className="btn-link" onClick={() => navigate('sell')}>Jual Akun</button>
        <button className="btn-link" onClick={() => navigate('testimoni')}>Testimoni</button>
      </div>
      © {new Date().getFullYear()} Indraa Store
    </div>
  );
}
