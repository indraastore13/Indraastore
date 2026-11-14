import { useState } from 'react';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { byNewest, fmt } from '@/core/lib/format';
import { waUrl } from '@/core/lib/whatsapp';
import { ordersApi } from './api';
import SkeletonCards from '@/shared/components/Skeleton';
import { OrderStepper } from './components/OrderStepper';
import { StatusBadge } from './components/StatusBadge';
import { statusMap } from './constants';
import type { Order, Status } from './types';

export default function OrdersPage() {
  const { user, navigate, notify } = useApp();
  const [filter, setFilter] = useState<'all' | Status>('all');
  const { data, error, loaded, reload } = usePoll(user ? ordersApi.mine : null, [] as Order[], [user?.uid]);
  const list = byNewest(data).filter(o => filter === 'all' || o.status === filter);

  const cancel = async (o: Order) => {
    if (!window.confirm(`Batalkan pesanan ${o.code || o.id}?`)) return;
    try { await ordersApi.setStatus(o.id, 'cancel'); notify('Pesanan dibatalkan.'); void reload(); }
    catch { notify('Gagal membatalkan pesanan (mungkin sudah diproses admin).', 'error'); }
  };

  return (
    <div className="orders-page">
      <div className="page-title">Pesanan</div>
      <div className="page-subtitle">Riwayat pesanan</div>
      <div className="order-filters">
        {(['all', 'pending', 'process', 'done', 'cancel'] as const).map(f => (
          <button key={f} className={`filter-btn ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>{f === 'all' ? 'Semua' : statusMap[f]}</button>
        ))}
      </div>
      {!user ? <div className="empty-state"><p>Silakan masuk untuk melihat pesanan</p></div>
        : error ? <div className="empty-state"><p>Gagal memuat pesanan: {error}</p></div>
        : !loaded ? <SkeletonCards kind="order" count={3} />
        : list.length === 0 ? (
          <div className="empty-state"><p>Belum ada pesanan</p>
            <button className="btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('services')}>Lihat Layanan</button></div>
        ) : list.map(o => (
          <div className="order-card" key={o.id}>
            <div className="order-info">
              <div className="order-name">{o.service}</div>
              <div className="order-id">{o.code || o.id}</div>
              <div className="order-date">{o.date} · {o.ingame}</div>
            </div>
            <div className="order-meta">
              <div className="order-price">{fmt(o.price)}{o.discount > 0 && <div className="order-promo">Hemat {fmt(o.discount)} · {o.promoCode}</div>}</div>
              <StatusBadge s={o.status} />
              {o.status === 'pending' && <button className="action-btn action-cancel" style={{ marginTop: '0.4rem' }} onClick={() => cancel(o)}>Batalkan</button>}
              {o.status !== 'cancel' && <a className="order-help" href={waUrl(`Halo Indraa Store, saya ingin menanyakan pesanan ${o.code || o.id} (${o.service}).`)} target="_blank" rel="noreferrer">Tanya admin</a>}
            </div>
            <OrderStepper status={o.status} />
          </div>
        ))}
    </div>
  );
}
