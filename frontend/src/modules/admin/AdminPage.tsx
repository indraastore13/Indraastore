import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { offersApi } from '@/modules/offers/api';
import { ordersApi } from '@/modules/orders/api';
import type { Offer } from '@/modules/offers/types';
import type { Order, Status } from '@/modules/orders/types';
import Icon, { type IconName } from '@/shared/components/Icons';
import AccountsPanel from './panels/AccountsPanel';
import AdsPanel from './panels/AdsPanel';
import DashboardPanel from './panels/DashboardPanel';
import LogsPanel from './panels/LogsPanel';
import OffersPanel from './panels/OffersPanel';
import OrdersPanel from './panels/OrdersPanel';
import PromoPanel from './panels/PromoPanel';
import ServicesPanel from './panels/ServicesPanel';
import StorePanel from './panels/StorePanel';
import TestimoniPanel from './panels/TestimoniPanel';
import UsersPanel from './panels/UsersPanel';
import StoreSwitch from './StoreSwitch';
import './admin2.css';

type Panel = 'dashboard' | 'orders' | 'promo' | 'ads' | 'store' | 'layanan' | 'users' | 'akun' | 'offers' | 'testimoni' | 'logs';
// Menu dikelompokkan supaya mudah dipindai.
const GROUPS: [string, [Panel, string][]][] = [
  ['Operasional', [['dashboard', 'Dashboard'], ['orders', 'Pesanan'], ['offers', 'Pengajuan']]],
  ['Katalog', [['layanan', 'Layanan'], ['akun', 'Akun'], ['promo', 'Promo'], ['ads', 'Iklan']]],
  ['Pengaturan', [['store', 'Toko'], ['users', 'Pengguna'], ['testimoni', 'Testimoni'], ['logs', 'Aktivitas']]],
];
// Tab bawah di HP; sisanya ada di lembar "Lainnya".
const BOTTOM: [Panel, IconName, string][] = [['dashboard', 'level', 'Dashboard'], ['orders', 'orders', 'Pesanan'], ['layanan', 'bag', 'Layanan']];

export default function AdminPage({ onLogout }: { onLogout: () => void }) {
  const { navigate } = useApp();
  const [panel, setPanel] = useState<Panel>('dashboard');
  const [ordersFilter, setOrdersFilter] = useState<Status | undefined>(undefined); // filter awal saat membuka Pesanan dari kartu Dashboard
  const [more, setMore] = useState(false);
  const { data: orders, reload } = usePoll(ordersApi.all, [] as Order[], [], 10000);
  const { data: offers, reload: reloadOffers } = usePoll(offersApi.all, [] as Offer[], [], 15000);
  const pendingOffers = offers.filter(o => o.status === 'pending').length;
  const pendingOrders = orders.filter(o => o.status === 'pending').length;
  useEffect(() => { void reload(); void reloadOffers(); }, [panel, reload, reloadOffers]);

  // Jumlah pesanan menunggu tampil di judul tab: "(3) ...".
  const baseTitle = useRef(document.title);
  useEffect(() => { document.title = pendingOrders > 0 ? `(${pendingOrders}) ${baseTitle.current}` : baseTitle.current; }, [pendingOrders]);
  useEffect(() => () => { document.title = baseTitle.current; }, []);
  // Tab bawah HP: beri tahu bagian lain (notifikasi) supaya tidak tertimpa.
  useEffect(() => { document.body.classList.add('has-adminnav'); return () => document.body.classList.remove('has-adminnav'); }, []);

  const go = (p: Panel) => { setPanel(p); setOrdersFilter(undefined); setMore(false); };
  const openOrders = (f: Status) => { setOrdersFilter(f); setPanel('orders'); setMore(false); };
  const badge = (k: Panel) => k === 'orders' ? pendingOrders : k === 'offers' ? pendingOffers : 0;
  const inBottom = BOTTOM.some(([k]) => k === panel);

  return (
    <div className="admin-layout">
      <div className="admin-sidebar">
        <div className="admin-logo"><img src="/logo-icon.png" alt="" /> Indraa Store</div>
        <StoreSwitch />
        {GROUPS.map(([title, items]) => (
          <div key={title}>
            <div className="sidebar-section">{title}</div>
            {items.map(([k, l]) => <button key={k} className={`sidebar-btn ${panel === k ? 'active' : ''}`} onClick={() => go(k)}>{l}{badge(k) > 0 && <span className="sidebar-badge">{badge(k)}</span>}</button>)}
          </div>
        ))}
        <div className="sidebar-gap" />
        <button className="sidebar-btn" onClick={() => navigate('home')}>Ke situs</button>
        <button className="sidebar-btn" onClick={onLogout}>Keluar</button>
      </div>

      <div className="admin-mtop"><span className="admin-mlogo"><img src="/logo-icon.png" alt="" />Indraa Store</span><StoreSwitch compact /></div>

      <div className="admin-content"><div className="admin-panel active">
        {panel === 'dashboard' && <DashboardPanel orders={orders} pendingOffers={pendingOffers} goOffers={() => go('offers')} goOrders={openOrders} />}
        {panel === 'orders' && <OrdersPanel key={ordersFilter ?? 'auto'} orders={orders} reload={() => void reload()} initialFilter={ordersFilter} />}
        {panel === 'promo' && <PromoPanel />}
        {panel === 'ads' && <AdsPanel />}
        {panel === 'store' && <StorePanel />}
        {panel === 'layanan' && <ServicesPanel />}
        {panel === 'users' && <UsersPanel orders={orders} />}
        {panel === 'akun' && <AccountsPanel />}
        {panel === 'offers' && <OffersPanel offers={offers} reload={() => void reloadOffers()} />}
        {panel === 'testimoni' && <TestimoniPanel />}
        {panel === 'logs' && <LogsPanel />}
      </div></div>

      <div className="admin-bnav" role="navigation" aria-label="Menu admin">
        {BOTTOM.map(([k, icon, label]) => (
          <button key={k} className={`admin-bnav-item${panel === k ? ' active' : ''}`} onClick={() => go(k)}>
            <span className="admin-bnav-ic"><Icon name={icon} size={22} />{badge(k) > 0 && <span className="admin-bnav-badge">{badge(k)}</span>}</span>{label}
          </button>
        ))}
        <button className={`admin-bnav-item${more || !inBottom ? ' active' : ''}`} aria-expanded={more} onClick={() => setMore(v => !v)}>
          <span className="admin-bnav-ic"><Icon name="menu" size={22} />{pendingOffers > 0 && <span className="admin-bnav-badge">{pendingOffers}</span>}</span>Lainnya
        </button>
      </div>

      {more && (
        <div className="admin-more-backdrop" onClick={() => setMore(false)}>
          <div className="admin-more" role="dialog" aria-label="Menu lainnya" onClick={e => e.stopPropagation()}>
            {GROUPS.map(([title, items]) => (
              <div key={title}>
                <div className="admin-more-title">{title}</div>
                <div className="admin-more-grid">
                  {items.map(([k, l]) => <button key={k} className={`admin-more-item${panel === k ? ' active' : ''}`} onClick={() => go(k)}>{l}{badge(k) > 0 && <span className="sidebar-badge">{badge(k)}</span>}</button>)}
                </div>
              </div>
            ))}
            <div className="admin-more-grid" style={{ marginTop: '0.9rem' }}>
              <button className="admin-more-item" onClick={() => navigate('home')}>Ke situs</button>
              <button className="admin-more-item" onClick={onLogout}>Keluar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
