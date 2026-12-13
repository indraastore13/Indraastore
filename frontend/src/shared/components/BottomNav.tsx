import { useApp } from '@/core/context';
import type { Page } from '@/core/types';
import Icon, { type IconName } from './Icons';
import NavLink from './NavLink';
import './bottomNav.css';

type Item = [Page, IconName, string];

// Menu bawah khusus HP: pintasan ke halaman yang paling sering dibuka, mudah dijangkau jempol.
export default function BottomNav({ view, cartCount }: { view: Page; cartCount: number }) {
  const { user } = useApp();
  const items: Item[] = [
    ['home', 'home', 'Beranda'], ['services', 'bag', 'Layanan'], ['accounts', 'tag', 'Akun'],
    ...(user ? [['orders', 'orders', 'Pesanan'], ['cart', 'cart', 'Keranjang']] as Item[] : [['auth', 'user', 'Masuk']] as Item[]),
  ];
  return (
    <div className="bnav" role="navigation" aria-label="Menu utama">
      {items.map(([page, icon, label]) => (
        <NavLink key={page} page={page} className={`bnav-item${view === page ? ' active' : ''}`}>
          <span className="bnav-ic"><Icon name={icon} size={22} />{page === 'cart' && cartCount > 0 && <span className="bnav-count">{cartCount}</span>}</span>
          <span>{label}</span>
        </NavLink>
      ))}
    </div>
  );
}
