import { useEffect, useState } from 'react';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { ordersApi } from '@/modules/orders/api';
import type { Order } from '@/modules/orders/types';
import AccountsPanel from './panels/AccountsPanel';
import DashboardPanel from './panels/DashboardPanel';
import OrdersPanel from './panels/OrdersPanel';
import StorePanel from './panels/StorePanel';
import TestimoniPanel from './panels/TestimoniPanel';
import UsersPanel from './panels/UsersPanel';

type Panel = 'dashboard' | 'orders' | 'store' | 'users' | 'akun' | 'testimoni';
const PANELS: [Panel, string][] = [['dashboard', 'Dashboard'], ['orders', 'Pesanan'], ['store', 'Toko'], ['users', 'Pengguna'], ['akun', 'Akun'], ['testimoni', 'Testimoni']];

export default function AdminPage({ onLogout }: { onLogout: () => void }) {
  const { navigate } = useApp();
  const [panel, setPanel] = useState<Panel>('dashboard');
  const { data: orders, reload } = usePoll(ordersApi.all, [] as Order[], [], 10000);
  useEffect(() => { void reload(); }, [panel, reload]);
  return (
    <div className="admin-layout">
      <div className="admin-sidebar">
        <div className="admin-logo"><img src="/logo-icon.png" alt="" /> Indraa Store</div>
                        {PANELS.map(([k, l]) => <button key={k} className={`sidebar-btn ${panel === k ? 'active' : ''}`} onClick={() => setPanel(k)}>{l}</button>)}
        <div className="sidebar-gap" />
        <button className="sidebar-btn" onClick={() => navigate('home')}>Ke situs</button>
        <button className="sidebar-btn" onClick={onLogout}>Keluar</button>
      </div>
      <div className="admin-content"><div className="admin-panel active">
        {panel === 'dashboard' && <DashboardPanel orders={orders} />}
        {panel === 'orders' && <OrdersPanel orders={orders} reload={() => void reload()} />}
        {panel === 'store' && <StorePanel />}
        {panel === 'users' && <UsersPanel />}
        {panel === 'akun' && <AccountsPanel />}
        {panel === 'testimoni' && <TestimoniPanel />}
      </div></div>
    </div>
  );
}
