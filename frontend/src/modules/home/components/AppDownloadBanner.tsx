import { isNative } from '@/core/native/push';
import Icon from '@/shared/components/Icons';
import NavLink from '@/shared/components/NavLink';
import '@/modules/download/download.css';

// Ajakan memasang aplikasi Android. Tidak ditampilkan bila website sudah dibuka di dalam aplikasinya.
export default function AppDownloadBanner() {
  if (isNative()) return null;
  return (
    <div className="app-banner-wrap">
      <div className="app-banner">
        <span className="ic-tile sm"><Icon name="phone" size={22} /></span>
        <div className="app-banner-body">
          <div className="app-banner-title">Pakai aplikasi Android Indraa Store</div>
          <div className="app-banner-text">Notifikasi status pesanan langsung di ponsel Anda.</div>
        </div>
        <NavLink page="download" className="btn-primary app-banner-btn">Unduh Aplikasi</NavLink>
      </div>
    </div>
  );
}
