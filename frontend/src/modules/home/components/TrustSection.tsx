import { useApp } from '@/core/context';
import { TRUST_POINTS } from '@/modules/help/content';
import Icon, { type IconName } from '@/shared/components/Icons';

// Ringkasan singkat untuk beranda; teks lengkapnya tetap ada di halaman Bantuan. Angka pesanan, ulasan, dan akun terjual ada di hero.
const BRIEF: Record<string, [IconName, string]> = {
  'Harga dihitung server': ['tag', 'Tidak bisa diubah'],
  'Status bisa dipantau': ['eye', 'Dari Menunggu sampai Selesai'],
  'Ulasan terverifikasi': ['shield', 'Dari pembeli asli'],
  'Akun ditahan 15 menit': ['clock', 'Tidak diambil orang lain'],
};

export default function TrustSection() {
  const { navigate } = useApp();
  return (
    <div className="trust-band">
      <div className="section">
        <h2 className="section-title">Kenapa Indraa Store</h2>
        <div className="trust-grid">
          {TRUST_POINTS.map(p => {
            const [icon, brief] = BRIEF[p.title] ?? ['shield' as IconName, p.text];
            return (
              <div className="trust-item" key={p.title}>
                <span className="ic-tile sm"><Icon name={icon} size={22} /></span>
                <div><div className="trust-item-title">{p.title}</div><div className="trust-item-text">{brief}</div></div>
              </div>
            );
          })}
        </div>
        <div className="trust-more"><button className="btn-link" onClick={() => navigate('help')}>Pertanyaan umum</button></div>
      </div>
    </div>
  );
}
