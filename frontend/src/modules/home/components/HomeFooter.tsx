import { SUPPORT_EMAIL } from '@/core/config';
import { useApp } from '@/core/context';
import Icon from '@/shared/components/Icons';

export default function HomeFooter() {
  const { navigate } = useApp();
  return (
    <div className="footer">
      <a className="footer-mail" href={`mailto:${SUPPORT_EMAIL}`}><Icon name="mail" size={16} />{SUPPORT_EMAIL}</a>
      <div className="footer-links">
        <button className="btn-link" onClick={() => navigate('help')}>Bantuan</button>
        <button className="btn-link" onClick={() => navigate('sell')}>Jual Akun</button>
        <button className="btn-link" onClick={() => navigate('testimoni')}>Testimoni</button>
        <button className="btn-link" onClick={() => navigate('legal')}>Syarat dan Privasi</button>
      </div>
      © {new Date().getFullYear()} Indraa Store
    </div>
  );
}
