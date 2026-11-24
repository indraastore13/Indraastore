import Icon, { type IconName } from '@/shared/components/Icons';

const STEPS: [IconName, string, string][] = [
  ['cart', 'Pilih layanan', 'Masukkan ke keranjang'],
  ['user', 'Checkout', 'Isi data akun'],
  ['chat', 'Konfirmasi', 'Lewat WhatsApp'],
  ['clock', 'Pengerjaan', 'Pantau di Pesanan'],
];

export default function HowItWorks() {
  return (
    <div className="section">
      <div className="section-title">Cara pesan</div>
      <div className="how-grid">
        {STEPS.map(([icon, title, desc], i) => (
          <div className="how-item" key={title}>
            <span className="how-no">{`0${i + 1}`}</span>
            <span className="ic-tile"><Icon name={icon} size={26} /></span>
            <div className="how-title">{title}</div>
            <div className="how-desc">{desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
