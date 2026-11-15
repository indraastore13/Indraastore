import { useApp } from '@/core/context';
import { fmtShort } from '@/core/lib/format';
import { SERVICES } from '@/modules/services/data/services';
import Icon, { type IconName } from '@/shared/components/Icons';
import type { Page } from '@/core/types';

// Pintasan ke kelompok layanan. Harga "Mulai ..." dihitung dari katalog yang sama dengan halaman Layanan.
const CARDS: { icon: IconName; name: string; cats?: string[]; page: Page }[] = [
  { icon: 'level', name: 'Joki Level', cats: ['joki', 'paketmurah'], page: 'services' },
  { icon: 'bolt', name: 'Raid', cats: ['raid', 'bossraid'], page: 'services' },
  { icon: 'fruit', name: 'Buah', cats: ['fruit'], page: 'services' },
  { icon: 'user', name: 'Akun', page: 'accounts' },
];

const minPrice = (cats: string[]) => {
  const p = SERVICES.filter(s => cats.includes(s.category)).map(s => s.price);
  return p.length ? Math.min(...p) : 0;
};

export default function Highlights() {
  const { navigate } = useApp();
  return (
    <div className="section">
      <h2 className="section-title">Layanan populer</h2>
      <div className="feat-grid">
        {CARDS.map(c => {
          const min = c.cats ? minPrice(c.cats) : 0;
          return (
            <button className="feat-card" key={c.name} onClick={() => navigate(c.page)}>
              <span className="ic-tile sm"><Icon name={c.icon} size={22} /></span>
              <span>
                <span className="feat-name">{c.name}</span>
                <span className="feat-sub">{min > 0 ? `Mulai ${fmtShort(min)}` : 'Lihat akun'}</span>
              </span>
              <span className="feat-arrow"><Icon name="arrow" size={18} /></span>
            </button>
          );
        })}
      </div>
      <div className="trust-more"><button className="btn-link" onClick={() => navigate('services')}>Lihat semua layanan</button></div>
    </div>
  );
}
