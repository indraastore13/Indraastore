import { useState } from 'react';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { byNewest, fmt } from '@/core/lib/format';
import { ordersApi } from './api';
import { StatusBadge } from './components/StatusBadge';
import { statusMap } from './constants';
import type { Order, Status } from './types';

export default function OrdersPage() {
  const { user, navigate, notify } = useApp();
  const [filter, setFilter] = useState<'all' | Status>('all');
  const { data, error, reload } = usePoll(user ? ordersApi.mine : null, [] as Order[], [user?.uid]);
  const list = byNewest(data).filter(o => filter === 'all' || o.status === filter);

  const cancel = async (o: Order) => {
    if (!window.confirm(`Batalkan pesanan ${o.code || o.id}?`)) return;
    try { await ordersApi.setStatus(o.id, 'cancel'); notify('Pesanan dibatalkan.'); void reload(); }
    catch { notify('Gagal membatalkan pesanan (mungkin sudah diproses admin).', 'error'); }
  };

  return (
    <div className="orders-page">
      <div className="page-title">Pesanan Saya</div>
      <div className="page-subtitle">Riwayat seluruh pesanan Anda</div>
      <div className="order-filters">
        {(['all', 'pending', 'process', 'done', 'cancel'] as const).map(f => (
          <button key={f} className={`filter-btn ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>{f === 'all' ? 'Semua' : statusMap[f]}</button>
        ))}
      </div>
      {!user ? <div className="empty-state"><p>Silakan masuk untuk melihat pesanan</p></div>
        : error ? <div className="empty-state"><p>Gagal memuat pesanan: {error}</p></div>
        : list.length === 0 ? (
          <div className="empty-state"><p>Belum ada pesanan</p>
            <button className="btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('home')}>Mulai Pesan</button></div>
        ) : list.map(o => (
          <div className="order-card" key={o.id}>
            <div className="order-info">
              <div className="order-name">{o.service}</div>
              <div className="order-id">{o.code || o.id}</div>
              <div className="order-date">{o.date} · {o.ingame}</div>
            </div>
            <div className="order-meta">
              <div className="order-price">{fmt(o.price)}</div>
              <StatusBadge s={o.status} />
              {o.status === 'pending' && <button className="action-btn action-cancel" style={{ marginTop: '0.4rem' }} onClick={() => cancel(o)}>Batalkan</button>}
            </div>
          </div>
        ))}
    </div>
  );
}
