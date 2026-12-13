import { useEffect, useState } from 'react';
import { APP_RELEASE } from '@/core/appRelease';
import { APP_APK_FILENAME, APP_APK_URL, APP_MIN_ANDROID } from '@/core/config';
import { useApp } from '@/core/context';
import { latestRelease, type UpdateInfo } from '@/core/native/appUpdate';
import { isNative } from '@/core/native/push';
import Icon, { type IconName } from '@/shared/components/Icons';
import './download.css';

const BENEFITS: [IconName, string, string][] = [
  ['bolt', 'Notifikasi pesanan', 'Terima kabar saat status pesanan Anda berubah, tanpa perlu membuka situs web.'],
  ['phone', 'Langsung dari layar utama', 'Satu ketukan dari ikon di ponsel, tanpa mengetik alamat situs web.'],
  ['orders', 'Isi sama dengan situs web', 'Layanan, akun dijual, keranjang, dan riwayat pesanan yang sama.'],
];

const STEPS: [string, string][] = [
  ['Unduh file APK', 'Ketuk tombol Unduh di atas. Jika peramban menanyakan, pilih tetap simpan.'],
  ['Buka file yang terunduh', 'Ketuk notifikasi unduhan atau cari di aplikasi File. Jika diminta, izinkan "Pasang dari sumber ini" untuk peramban yang Anda gunakan.'],
  ['Pasang dan masuk', 'Ketuk Pasang, buka Indraa Store, lalu masuk dengan akun yang sama seperti di situs web. Izinkan notifikasi agar info pesanan masuk.'],
];

const sizeMb = (bytes: number) => `${(bytes / 1048576).toFixed(1).replace('.', ',')} MB`;

export default function DownloadPage() {
  const { navigate } = useApp();
  const android = /Android/i.test(navigator.userAgent);
  // Sumber utama = rilis terbaru di GitHub (dibaca server). Data bawaan website dipakai bila rilis belum ada / server tidak terjangkau.
  const [gh, setGh] = useState<UpdateInfo | null>(null);
  useEffect(() => { let alive = true; void latestRelease().then(r => { if (alive) setGh(r); }); return () => { alive = false; }; }, []);
  const fromGh = !!gh && /^https:\/\//.test(gh.url);
  const version = fromGh ? gh.latest : APP_RELEASE.version;
  const bytes = fromGh && gh.size ? gh.size : (fromGh ? 0 : APP_RELEASE.bytes);
  const sha = fromGh ? (gh.sha256 || '') : APP_RELEASE.sha256;
  const href = fromGh ? gh.url : APP_APK_URL;

  // Sedang dibuka di dalam aplikasi: tidak perlu mengunduh lagi.
  if (isNative()) {
    return (
      <div className="orders-page dl-page">
        <h1 className="page-title">Aplikasi Indraa Store</h1>
        <div className="dl-card dl-native">
          <span className="ic-tile sm"><Icon name="shield" size={22} /></span>
          <div>
            <div className="dl-card-title">Anda sudah memakai aplikasinya</div>
            <div className="dl-card-text">Versi terbaru dapat diunduh dari situs web Indraa Store di peramban ponsel.</div>
          </div>
          <button className="btn-secondary" onClick={() => navigate('home')}>Ke Beranda</button>
        </div>
      </div>
    );
  }

  return (
    <div className="orders-page dl-page">
      <h1 className="page-title">Aplikasi Android</h1>
      <div className="page-subtitle">Pesan joki dan pantau status pesanan langsung dari ponsel, lengkap dengan notifikasi.</div>

      <div className="dl-card dl-main">
        <img className="dl-logo" src="/logo-icon.png" alt="" width={64} height={64} />
        <div className="dl-main-body">
          <div className="dl-card-title">Indraa Store untuk Android</div>
          <ul className="dl-chips" aria-label="Informasi aplikasi">
            <li>Versi {version}</li>
            {bytes > 0 && <li>{sizeMb(bytes)}</li>}
            <li>Android {APP_MIN_ANDROID}+</li>
          </ul>
        </div>
        <a className="btn-primary dl-btn" href={href} download={APP_APK_FILENAME}>
          <Icon name="download" size={18} />Download APK
        </a>
        {!android && (
          <p className="dl-note">Aplikasi ini khusus Android. Di iPhone atau komputer, gunakan situs web seperti biasa. Untuk memasangnya, buka halaman ini dari ponsel Android.</p>
        )}
      </div>

      <div className="dl-grid">
        {BENEFITS.map(([icon, title, text]) => (
          <div className="dl-benefit" key={title}>
            <span className="ic-tile sm"><Icon name={icon} size={22} /></span>
            <div><div className="dl-benefit-title">{title}</div><div className="dl-benefit-text">{text}</div></div>
          </div>
        ))}
      </div>

      <div className="admin-h2">Cara memasang</div>
      <ol className="dl-steps">
        {STEPS.map(([title, text]) => (
          <li key={title}><div className="dl-step-title">{title}</div><div className="dl-step-text">{text}</div></li>
        ))}
      </ol>

      <div className="dl-safe">
        <div className="dl-safe-title">Unduh hanya dari situs web resmi ini</div>
        <p>Aplikasi ini dibagikan langsung (bukan lewat Play Store), jadi Android atau Play Protect mungkin menampilkan peringatan sebelum memasang. Itu wajar untuk file APK. Jangan pasang file bernama sama dari tempat lain.</p>
        {sha && (
          <details>
            <summary>Verifikasi file (opsional)</summary>
            <p>Cocokkan SHA-256 file yang Anda unduh dengan kode berikut. Jika berbeda, jangan dipasang.</p>
            <code className="dl-hash">{sha}</code>
          </details>
        )}
      </div>

      <div className="help-cta">
        <button className="btn-secondary" onClick={() => navigate('help')}>Butuh bantuan?</button>
        <button className="btn-secondary" onClick={() => navigate('home')}>Kembali ke Beranda</button>
      </div>
    </div>
  );
}
