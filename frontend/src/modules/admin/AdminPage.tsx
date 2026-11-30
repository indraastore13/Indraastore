import { useEffect, useState } from 'react';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { offersApi } from '@/modules/offers/api';
import { ordersApi } from '@/modules/orders/api';
import type { Offer } from '@/modules/offers/types';
import type { Order } from '@/modules/orders/types';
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

type Panel = 'dashboard' | 'orders' | 'promo' | 'ads' | 'store' | 'layanan' | 'users' | 'akun' | 'offers' | 'testimoni' | 'logs';
const PANELS: [Panel, string][] = [['dashboard', 'Dashboard'], ['orders', 'Pesanan'], ['promo', 'Promo'], ['ads', 'Iklan'], ['store', 'Toko'], ['layanan', 'Layanan'], ['users', 'Pengguna'], ['akun', 'Akun'], ['offers', 'Pengajuan'], ['testimoni', 'Testimoni'], ['logs', 'Aktivitas']];

export default function AdminPage({ onLogout }: { onLogout: () => void }) {
  const { navigate } = useApp();
  const [panel, setPanel] = useState<Panel>('dashboard');
  const { data: orders, reload } = usePoll(ordersApi.all, [] as Order[], [], 10000);
  const { data: offers, reload: reloadOffers } = usePoll(offersApi.all, [] as Offer[], [], 15000);
  const pendingOffers = offers.filter(o => o.status === 'pending').length;
  useEffect(() => { void reload(); void reloadOffers(); }, [panel, reload, reloadOffers]);
  return (
    <div className="admin-layout">
      <div className="admin-sidebar">
        <div className="admin-logo"><img src="/logo-icon.png" alt="" /> Indraa Store</div>
        {PANELS.map(([k, l]) => <button key={k} className={`sidebar-btn ${panel === k ? 'active' : ''}`} onClick={() => setPanel(k)}>{l}{k === 'offers' && pendingOffers > 0 && <span className="sidebar-badge">{pendingOffers}</span>}</button>)}
        <div className="sidebar-gap" />
        <button className="sidebar-btn" onClick={() => navigate('home')}>Ke situs</button>
        <button className="sidebar-btn" onClick={onLogout}>Keluar</button>
      </div>
      <div className="admin-content"><div className="admin-panel active">
        {panel === 'dashboard' && <DashboardPanel orders={orders} pendingOffers={pendingOffers} goOffers={() => setPanel('offers')} />}
        {panel === 'orders' && <OrdersPanel orders={orders} reload={() => void reload()} />}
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
    </div>
  );
}
