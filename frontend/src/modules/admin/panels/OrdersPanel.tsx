import { useState } from 'react';
import { useApp } from '@/core/context';
import { downloadCsv } from '@/core/lib/csv';
import { byNewest, fmt } from '@/core/lib/format';
import { ordersApi } from '@/modules/orders/api';
import { StatusBadge } from '@/modules/orders/components/StatusBadge';
import { statusMap } from '@/modules/orders/constants';
import type { Order, Status } from '@/modules/orders/types';
import { Empty, mono } from './shared';

export default function OrdersPanel({ orders, reload }: { orders: Order[]; reload: () => void }) {
  const { notify } = useApp();
  const [filter, setFilter] = useState<'all' | Status>('all');
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const list = byNewest(orders).filter(o => (filter === 'all' || o.status === filter) &&
    (!needle || [o.code, o.user, o.service, o.ingame, o.promoCode].some(t => (t || '').toLowerCase().includes(needle))));
  const exportCsv = () => downloadCsv(`pesanan-${new Date().toISOString().slice(0, 10)}.csv`,
    [['Kode', 'User', 'Layanan', 'In-Game', 'Harga', 'Kode Promo', 'Potongan', 'Tanggal', 'Status', 'Catatan'], ...list.map(o => [o.code || o.id, o.user, o.service, o.ingame, o.price, o.promoCode, o.discount, o.date, statusMap[o.status], o.note])]);
  const setStatus = async (o: Order, s: Status) => {
    try { await ordersApi.setStatus(o.id, s); notify('Status pesanan diperbarui.'); reload(); } catch { notify('Gagal memperbarui status pesanan.', 'error'); }
  };
  const del = async (o: Order) => {
    if (!window.confirm(`Hapus pesanan ${o.code || o.id}?`)) return;
    try { await ordersApi.remove(o.id); notify('Pesanan dihapus.'); reload(); } catch { notify('Gagal menghapus pesanan.', 'error'); }
  };
  return (
    <>
      <div className="admin-section-title">Pesanan</div>
      <div className="admin-section-sub">Perbarui status pesanan</div>
      <div className="order-filters">
        {(['all', 'pending', 'process', 'done', 'cancel'] as const).map(f => <button key={f} className={`filter-btn ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>{f === 'all' ? 'Semua' : statusMap[f]}</button>)}
      </div>
      <div className="admin-toolbar">
        <input className="form-input" placeholder="Cari kode, user, layanan, in-game, promo..." value={q} onChange={e => setQ(e.target.value)} />
        <button className="btn-secondary admin-export" disabled={list.length === 0} onClick={exportCsv}>Ekspor CSV ({list.length})</button>
      </div>
      <div className="table-wrapper"><table className="admin-table">
        {list.length === 0 ? <Empty cols={8} text="Tidak ada pesanan" /> : <><thead><tr><th>ID</th><th>User</th><th>Layanan</th><th>In-Game</th><th>Harga</th><th>Tanggal</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>{list.map(o => (
            <tr key={o.id}><td style={mono}>{o.code || o.id}</td><td>{o.user}</td><td>{o.service}</td><td>{o.ingame}</td><td>{fmt(o.price)}{o.discount > 0 && <div className="order-promo">{o.promoCode} −{fmt(o.discount)}</div>}</td><td>{o.date}</td><td><StatusBadge s={o.status} /></td>
              <td>
                {o.status === 'pending' && <button className="action-btn action-process" onClick={() => setStatus(o, 'process')}>Proses</button>}
                {o.status === 'process' && <button className="action-btn action-done" onClick={() => setStatus(o, 'done')}>Selesai</button>}
                {(o.status === 'pending' || o.status === 'process') && <button className="action-btn action-cancel" onClick={() => setStatus(o, 'cancel')}>Batal</button>}
                <button className="action-btn action-del" onClick={() => del(o)}>Hapus</button>
              </td></tr>))}</tbody></>}
      </table></div>
    </>
  );
}
