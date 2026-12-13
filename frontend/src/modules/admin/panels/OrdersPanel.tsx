import { useState } from 'react';
import { useApp } from '@/core/context';
import { downloadCsv } from '@/core/lib/csv';
import { byNewest, fmt } from '@/core/lib/format';
import Modal from '@/shared/components/Modal';
import { credsApi, ordersApi } from '@/modules/orders/api';
import { StatusBadge } from '@/modules/orders/components/StatusBadge';
import { statusMap } from '@/modules/orders/constants';
import type { AdminCreds, Order, Status } from '@/modules/orders/types';
import { orderLabel } from '@/modules/orders/label';
import { Empty, mono } from './shared';
import { confirmDialog } from '@/shared/components/ConfirmDialog';

type Filter = 'all' | Status;
// Yang perlu dikerjakan lebih dulu: Menunggu, lalu Diproses, lalu sisanya.
const RANK: Record<Status, number> = { pending: 0, process: 1, done: 2, cancel: 3 };
const FILTERS: Filter[] = ['pending', 'process', 'done', 'cancel', 'all'];

export default function OrdersPanel({ orders, reload, initialFilter }: { orders: Order[]; reload: () => void; initialFilter?: Status }) {
  const { notify } = useApp();
  // Awalnya langsung ke Menunggu bila ada, supaya yang perlu dikerjakan terlihat duluan.
  const [filter, setFilter] = useState<Filter>(() => initialFilter ?? (orders.some(o => o.status === 'pending') ? 'pending' : 'all'));
  const [q, setQ] = useState('');
  const [shown, setShown] = useState<AdminCreds | null>(null);
  const [opening, setOpening] = useState(false);
  const needle = q.trim().toLowerCase();
  const countOf = (f: Filter) => f === 'all' ? orders.length : orders.filter(o => o.status === f).length;
  const list = [...byNewest(orders)].sort((a, b) => RANK[a.status] - RANK[b.status])
    .filter(o => (filter === 'all' || o.status === filter) && (!needle || [o.code, o.user, o.service, o.ingame, o.promoCode].some(t => (t || '').toLowerCase().includes(needle))));
  const exportCsv = () => downloadCsv(`pesanan-${new Date().toISOString().slice(0, 10)}.csv`,
    [['Kode', 'User', 'Layanan', 'Jumlah', 'In-Game', 'Harga', 'Kode Promo', 'Potongan', 'Tanggal', 'Status', 'Catatan'], ...list.map(o => [o.code || o.id, o.user, o.service, o.qty, o.ingame, o.price, o.promoCode, o.discount, o.date, statusMap[o.status], o.note])]);
  const setStatus = async (o: Order, s: Status) => {
    try { await ordersApi.setStatus(o.id, s); notify('Status pesanan diperbarui.'); reload(); } catch { notify('Gagal memperbarui status pesanan.', 'error'); }
  };
  const del = async (o: Order) => {
    if (!(await confirmDialog({ title: 'Hapus pesanan', message: `Pesanan ${o.code || o.id} akan dihapus.`, confirmText: 'Hapus', danger: true }))) return;
    try { await ordersApi.remove(o.id); notify('Pesanan dihapus.'); reload(); } catch { notify('Gagal menghapus pesanan.', 'error'); }
  };
  const reveal = async (o: Order) => {
    setOpening(true);
    try { setShown(await credsApi.reveal(o.checkoutId)); }
    catch (e) { notify((e as Error).message || 'Gagal membuka data akun.', 'error'); }
    finally { setOpening(false); }
  };
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); notify('Disalin.'); } catch { notify('Gagal menyalin.', 'error'); } };
  const row = (label: string, v: string) => (
    <div className="cart-summary-row"><span>{label}</span><span style={{ ...mono, cursor: 'pointer' }} title="Klik untuk menyalin" onClick={() => void copy(v)}>{v}</span></div>
  );
  // Tombol aksi yang sama dipakai di tabel (desktop) dan kartu (HP).
  const actions = (o: Order) => (
    <>
      {o.status === 'pending' && <button className="action-btn action-process" onClick={() => setStatus(o, 'process')}>Proses</button>}
      {o.status === 'process' && <button className="action-btn action-done" onClick={() => setStatus(o, 'done')}>Selesai</button>}
      {(o.status === 'pending' || o.status === 'process') && <button className="action-btn action-cancel" onClick={() => setStatus(o, 'cancel')}>Batal</button>}
      {o.hasCreds && <button className="action-btn" disabled={opening} onClick={() => reveal(o)}>Akses akun</button>}
      <button className="action-btn action-del" onClick={() => del(o)}>Hapus</button>
    </>
  );
  return (
    <>
      <div className="admin-section-title">Pesanan</div>
      <div className="admin-section-sub">Perbarui status pesanan</div>
      <div className="order-filters">
        {FILTERS.map(f => <button key={f} className={`filter-btn ${filter === f ? 'active' : ''}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f === 'all' ? 'Semua' : statusMap[f]} ({countOf(f)})</button>)}
      </div>
      <div className="admin-toolbar">
        <input className="form-input" placeholder="Cari kode, user, layanan, in-game, promo..." value={q} onChange={e => setQ(e.target.value)} />
        <button className="btn-secondary admin-export" disabled={list.length === 0} onClick={exportCsv}>Ekspor CSV ({list.length})</button>
      </div>
      <div className="table-wrapper ord-table-wrap"><table className="admin-table">
        {list.length === 0 ? <Empty cols={8} text="Tidak ada pesanan" /> : <><thead><tr><th>ID</th><th>User</th><th>Layanan</th><th>In-Game</th><th>Harga</th><th>Tanggal</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>{list.map(o => (
            <tr key={o.id}><td style={mono}>{o.code || o.id}</td><td>{o.user}</td><td>{orderLabel(o)}</td><td>{o.ingame}</td><td>{fmt(o.price)}{o.discount > 0 && <div className="order-promo">{o.promoCode} −{fmt(o.discount)}</div>}</td><td>{o.date}</td><td><StatusBadge s={o.status} /></td>
              <td>{actions(o)}</td></tr>))}</tbody></>}
      </table></div>
      <div className="ord-cards">
        {list.length === 0 && <div className="empty-state"><p>Tidak ada pesanan</p></div>}
        {list.map(o => (
          <div className={`ord-card st-${o.status}`} key={o.id}>
            <div className="ord-card-top"><span style={mono}>{o.code || o.id}</span><StatusBadge s={o.status} /></div>
            <div className="ord-card-name">{orderLabel(o)}</div>
            <div className="ord-card-meta">{fmt(o.price)}{o.discount > 0 && ` (${o.promoCode} −${fmt(o.discount)})`}</div>
            <div className="ord-card-meta">{[o.user, o.ingame, o.date].filter(Boolean).join(' · ')}</div>
            <div className="ord-card-actions">{actions(o)}</div>
          </div>
        ))}
      </div>
      <Modal open={!!shown} onClose={() => setShown(null)} label="Data akun pesanan">
        <div className="modal-title">Data akun ({shown?.orders.join(', ')})</div>
        {shown && <>
          {row('Username', shown.username)}
          {row('Password', shown.password)}
          {shown.codes.map((c, i) => row(`Backup code ${i + 1}`, c))}
          <p className="creds-note">Klik nilai untuk menyalin. Data hilang otomatis saat semua pesanan dalam pemesanan ini selesai atau dibatalkan. Jangan dibagikan atau disimpan di tempat lain.</p>
        </>}
        <div className="modal-btns"><button className="modal-btn modal-cancel" onClick={() => setShown(null)}>Tutup</button></div>
      </Modal>
    </>
  );
}
