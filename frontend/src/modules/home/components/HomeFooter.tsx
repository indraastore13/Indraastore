import { SUPPORT_EMAIL } from '@/core/config';
import { isNative } from '@/core/native/push';
import Icon from '@/shared/components/Icons';
import NavLink from '@/shared/components/NavLink';

export default function HomeFooter() {
  return (
    <div className="footer">
      <a className="footer-mail" href={`mailto:${SUPPORT_EMAIL}`}><Icon name="mail" size={16} />{SUPPORT_EMAIL}</a>
      <div className="footer-links">
        <NavLink page="help" className="btn-link">Bantuan</NavLink>
        <NavLink page="help" className="btn-link">Pertanyaan Umum</NavLink>
        <NavLink page="sell" className="btn-link">Jual Akun</NavLink>
        <NavLink page="testimoni" className="btn-link">Testimoni</NavLink>
        {!isNative() && <NavLink page="download" className="btn-link">Aplikasi Android</NavLink>}
        <NavLink page="legal" className="btn-link">Syarat dan Privasi</NavLink>
      </div>
      © {new Date().getFullYear()} Indraa Store
    </div>
  );
}
