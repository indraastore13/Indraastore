import { useEffect, useState } from 'react';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { byNewest, fmt } from '@/core/lib/format';
import { setReviewDraft } from '@/core/lib/handoff';
import Modal from '@/shared/components/Modal';
import { credsApi, ordersApi } from './api';
import CredsForm from './components/CredsForm';
import { cleanCreds, credsError, emptyCreds } from './creds';
import SkeletonCards from '@/shared/components/Skeleton';
import './orders2.css';
import OrderDetail from './components/OrderDetail';
import OrderSidebar from './components/OrderSidebar';
import { StatusBadge } from './components/StatusBadge';
import { statusMap } from './constants';
import { orderLabel } from './label';
import type { Creds, Order, Status } from './types';
import { confirmDialog } from '@/shared/components/ConfirmDialog';

const idFromUrl = () => new URLSearchParams(window.location.search).get('id');

export default function OrdersPage({ onReorder }: { onReorder: (serviceId: number, qty: number) => void }) {
  const { user, navigate, notify, services } = useApp();
  const canReorder = (o: Order) => o.serviceId > 0 && services.some(s => s.id === o.serviceId && s.badge !== 'Stok Habis');
  const review = (o: Order) => { setReviewDraft(o.service); navigate('testimoni'); };
  const [filter, setFilter] = useState<'all' | Status>('all');
  const { data, error, loaded, reload } = usePoll(user ? ordersApi.mine : null, [] as Order[], [user?.uid]);
  const [credOrder, setCredOrder] = useState<Order | null>(null);
  const [creds, setCreds] = useState<Creds>(emptyCreds);
  const [busy, setBusy] = useState(false);
  const list = byNewest(data).filter(o => filter === 'all' || o.status === filter);

  // Detail punya alamat sendiri (/pesanan?id=...) supaya tombol Kembali di browser/HP kembali ke daftar.
  const [openId, setOpenId] = useState(idFromUrl);
  const opened = openId ? data.find(o => o.id === openId) : undefined;
  useEffect(() => {
    const onPop = () => setOpenId(idFromUrl());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const openOrder = (id: string) => {
    window.history.pushState({ orderDetail: true }, '', `/pesanan?id=${encodeURIComponent(id)}`);
    setOpenId(id);
    window.scrollTo({ top: 0 });
  };
  const closeOrder = () => {
    if (!openId) return;
    if (window.history.state?.orderDetail) window.history.back();
    else { window.history.replaceState(null, '', '/pesanan'); setOpenId(null); }
  };

  const cancel = async (o: Order) => {
    if (!(await confirmDialog({ title: 'Batalkan pesanan', message: `Pesanan ${o.code || o.id} akan dibatalkan.`, confirmText: 'Batalkan pesanan', danger: true, cancelText: 'Kembali' }))) return;
    try { await ordersApi.setStatus(o.id, 'cancel'); notify('Pesanan dibatalkan.'); void reload(); }
    catch { notify('Gagal membatalkan pesanan (mungkin sudah diproses admin).', 'error'); }
  };

  const closeCreds = () => { if (busy) return; setCredOrder(null); setCreds(emptyCreds()); };
  const saveCreds = async () => {
    if (!credOrder) return;
    const err = credsError(creds);
    if (err) { notify(err, 'error'); return; }
    setBusy(true);
    try { await credsApi.update(credOrder.checkoutId, cleanCreds(creds)); notify('Data akun diperbarui.'); setBusy(false); setCredOrder(null); setCreds(emptyCreds()); }
    catch (e) { setBusy(false); notify((e as Error).message || 'Gagal memperbarui data akun.', 'error'); }
  };

  return (
    <div className="orders-page od-layout">
      <OrderSidebar onList={closeOrder} />
      <div className="od-content">
      {opened ? (
        <OrderDetail order={opened} canReorder={canReorder(opened)} onBack={closeOrder} onCancel={() => cancel(opened)}
          onReview={() => review(opened)} onReorder={() => onReorder(opened.serviceId, opened.qty)} onCreds={() => setCredOrder(opened)} />
      ) : (<>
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
          <button className="order-card od-row" key={o.id} onClick={() => openOrder(o.id)}>
            <span className="order-info">
              <span className="order-name">{orderLabel(o)}</span>
              <span className="order-id">{o.code || o.id}</span>
              <span className="order-date">{o.date} · {o.ingame}</span>
              {o.accountId && o.status === 'pending' && <span className="order-date">Akun ditahan 15 menit. Buka detail lalu lanjutkan lewat WhatsApp.</span>}
            </span>
            <span className="order-meta">
              <span className="order-price">{fmt(o.price)}</span>
              <StatusBadge s={o.status} />
              <span className="od-more">Lihat detail</span>
            </span>
          </button>
        ))}
      </>)}
      </div>
      <Modal open={!!credOrder} onClose={closeCreds} label="Perbarui data akun">
        <div className="modal-title">Perbarui data akun</div>
        <p className="creds-note">Berlaku untuk semua pesanan dari checkout {credOrder?.code || ''}. Isi ulang semua kolom; data lama akan diganti.</p>
        <CredsForm value={creds} onChange={setCreds} disabled={busy} />
        <div className="modal-btns">
          <button className="modal-btn modal-cancel" disabled={busy} onClick={closeCreds}>Batal</button>
          <button className="modal-btn modal-confirm" disabled={busy} onClick={saveCreds}>{busy ? 'Menyimpan...' : 'Simpan'}</button>
        </div>
      </Modal>
    </div>
  );
}
