import { useState } from 'react';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { byNewest, fmt } from '@/core/lib/format';
import { waUrl } from '@/core/lib/contact';
import { setReviewDraft } from '@/core/lib/handoff';
import Modal from '@/shared/components/Modal';
import { credsApi, ordersApi } from './api';
import CredsForm from './components/CredsForm';
import { cleanCreds, credsError, emptyCreds } from './creds';
import SkeletonCards from '@/shared/components/Skeleton';
import './orders2.css';
import { OrderStepper } from './components/OrderStepper';
import { StatusBadge } from './components/StatusBadge';
import { statusMap } from './constants';
import { orderLabel } from './label';
import type { Creds, Order, Status } from './types';
import { confirmDialog } from '@/shared/components/ConfirmDialog';

const HINT: Partial<Record<Status, string>> = {
  pending: 'Menunggu konfirmasi admin. Lanjutkan lewat WhatsApp bila belum.',
  process: 'Pesanan sedang dikerjakan admin.',
  done: 'Pesanan selesai. Terima kasih sudah berbelanja.',
};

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
              <div className="order-name">{orderLabel(o)}</div>
              <div className="order-id">{o.code || o.id}</div>
              <div className="order-date">{o.date} · {o.ingame}</div>
              {HINT[o.status] && <div className="order-hint">{HINT[o.status]}</div>}
              {o.accountId && o.status === 'pending' && <div className="order-date">Akun ditahan 15 menit sejak pesanan dibuat. Lanjutkan lewat WhatsApp admin, atau pesanan dibatalkan otomatis.</div>}
            </div>
            <div className="order-meta">
              <div className="order-price">{fmt(o.price)}{o.discount > 0 && <div className="order-promo">Hemat {fmt(o.discount)} · {o.promoCode}</div>}</div>
              <StatusBadge s={o.status} />
              {o.status === 'done' && <button className="action-btn action-btn-pri" style={{ marginTop: '0.4rem' }} onClick={() => review(o)}>Beri ulasan</button>}
              {o.status === 'done' && !o.accountId && <button className="action-btn" style={{ marginTop: '0.4rem' }} disabled={!canReorder(o)} title={canReorder(o) ? '' : 'Layanan ini sedang tidak tersedia'} onClick={() => onReorder(o.serviceId, o.qty)}>Pesan lagi</button>}
              {o.status === 'pending' && <button className="action-btn action-cancel" style={{ marginTop: '0.4rem' }} onClick={() => cancel(o)}>Batalkan</button>}
              {o.hasCreds && (o.status === 'pending' || o.status === 'process') && <button className="action-btn" style={{ marginTop: '0.4rem' }} onClick={() => setCredOrder(o)}>Perbarui data akun</button>}
              {o.status !== 'cancel' && o.status !== 'done' && <a className="order-help order-help-btn" target="_blank" rel="noreferrer" href={waUrl(`Halo Indraa Store, saya ingin menanyakan pesanan ${o.code || o.id} (${orderLabel(o)}).`)}>Chat admin tentang pesanan ini</a>}
            </div>
            <OrderStepper status={o.status} />
          </div>
        ))}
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
