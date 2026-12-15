import { useApp } from '@/core/context';
import type { Page } from '@/core/types';
import Icon, { type IconName } from '@/shared/components/Icons';

const LINKS: [Page, string, IconName][] = [
  ['orders', 'Daftar Pesanan', 'orders'], ['cart', 'Keranjang', 'cart'], ['profile', 'Profil', 'user'],
  ['testimoni', 'Testimoni', 'star'], ['help', 'Bantuan', 'chat'],
];

// Kolom kiri halaman Pesanan (layar lebar saja; di HP sudah ada menu bawah).
export default function OrderSidebar({ onList }: { onList: () => void }) {
  const { user, navigate } = useApp();
  if (!user) return null;
  return (
    <aside className="od-side">
      <div className="od-user">
        <span className="od-avatar" aria-hidden="true">{user.username.slice(0, 1).toUpperCase()}</span>
        <div>
          <strong>{user.username}</strong>
          {user.ingame && <span>{user.ingame}</span>}
        </div>
      </div>
      <div className="od-menu" role="navigation" aria-label="Menu akun">
        {LINKS.map(([page, label, icon]) => (
          <button key={page} className={page === 'orders' ? 'active' : ''} aria-current={page === 'orders' ? 'page' : undefined}
            onClick={() => (page === 'orders' ? onList() : navigate(page))}>
            <Icon name={icon} size={20} />{label}
          </button>
        ))}
      </div>
    </aside>
  );
}
