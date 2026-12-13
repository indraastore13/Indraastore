import type { IconName } from '@/shared/components/Icons';
import Icon from '@/shared/components/Icons';
import NavLink from '@/shared/components/NavLink';
import type { PublicStats } from '../api';

const num = (v: number) => v.toLocaleString('id-ID');

// Baris bukti kepercayaan di bawah hero. Angkanya dari /stats (data asli); bagian yang masih 0 tidak ditampilkan,
// dan seluruh baris hilang bila server belum menjawab.
export default function RatingStrip({ stats }: { stats: PublicStats | null }) {
  if (!stats) return null;
  const items: [IconName, string][] = [];
  if (stats.reviewCount > 0 && stats.ratingAvg > 0) items.push(['star', `${stats.ratingAvg.toFixed(1).replace('.', ',')} dari ${num(stats.reviewCount)} ulasan`]);
  if (stats.completedOrders > 0) items.push(['orders', `${num(stats.completedOrders)} pesanan selesai`]);
  if (stats.soldAccounts > 0) items.push(['tag', `${num(stats.soldAccounts)} akun terjual`]);
  if (items.length === 0) return null;
  return (
    <div className="rating-wrap">
      <NavLink page="testimoni" className="rating-strip">
        {items.map(([icon, text]) => <span className="rating-item" key={text}><Icon name={icon} size={18} />{text}</span>)}
        <span className="rating-more">Lihat testimoni</span>
      </NavLink>
    </div>
  );
}
