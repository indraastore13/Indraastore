import { useState } from 'react';
import { useApp } from '@/core/context';
import { byNewest, csv, fmt } from '@/core/lib/format';
import { offersApi } from '@/modules/offers/api';
import { OFFER_BADGE, OFFER_LABEL, type Offer, type OfferStatus } from '@/modules/offers/types';
import { confirmDialog } from '@/shared/components/ConfirmDialog';

// Nomor lokal (08..) diubah ke format internasional untuk tautan wa.me.
const waNumber = (n: string) => (n.startsWith('0') ? '62' + n.slice(1) : n.startsWith('8') ? '62' + n : n);

function OfferRow({ o, onDone }: { o: Offer; onDone: () => void }) {
  const { notify } = useApp();
  const [price, setPrice] = useState(String(o.harga));
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const photos = csv(o.foto);

  const review = async (action: 'approve' | 'reject') => {
    const harga = parseInt(price, 10);
    if (action === 'approve' && (!harga || harga < 1000)) { notify('Isi harga jual yang valid.', 'error'); return; }
    if (action === 'reject' && !note.trim() && !(await confirmDialog({ title: 'Tolak tanpa alasan', message: 'Catatan alasan penolakan belum diisi. Tetap tolak pengajuan ini?', confirmText: 'Tolak', danger: true }))) return;
    if (action === 'approve' && !(await confirmDialog({ title: 'Setujui pengajuan', message: `Akun "${o.nama}" akan ditayangkan dengan harga ${fmt(harga)}.`, confirmText: 'Setujui' }))) return;
    setBusy(true);
    try {
      await offersApi.review(o.id, { action, adminNote: note.trim(), ...(action === 'approve' ? { harga } : {}) });
      notify(action === 'approve' ? 'Akun disetujui dan sudah tayang.' : 'Pengajuan ditolak.'); onDone();
    } catch (e) { notify((e as Error).message || 'Gagal memproses pengajuan.', 'error'); onDone(); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!(await confirmDialog({ title: 'Hapus pengajuan', message: 'Pengajuan ini akan dihapus. Akun yang sudah tayang tidak ikut terhapus.', confirmText: 'Hapus', danger: true }))) return;
    try { await offersApi.remove(o.id); notify('Pengajuan dihapus.'); onDone(); } catch { notify('Gagal menghapus pengajuan.', 'error'); }
  };
  const detail = (label: string, v: string) => v ? <div className="offer-detail"><span>{label}</span>{v}</div> : null;
  const wa = `https://wa.me/${waNumber(o.contact)}?text=${encodeURIComponent(`Halo ${o.user}, saya admin Indraa Store terkait pengajuan akun "${o.nama}".`)}`;

  return (
    <div className="offer-admin-card">
      <div className="offer-admin-head">
        <div><div className="order-name">{o.nama}</div><div className="order-date">oleh {o.user} · Level {o.level} · diminta {fmt(o.harga)}</div></div>
        <span className={`status-badge ${OFFER_BADGE[o.status]}`}>{OFFER_LABEL[o.status]}</span>
      </div>
      {photos.length > 0 && <div className="offer-photos">{photos.map(p => <a key={p} href={p} target="_blank" rel="noreferrer"><img src={p} alt="Foto akun" loading="lazy" /></a>)}</div>}
      {detail('Buah permanent', o.permanent)}{detail('Fruit inventory', o.fruitInv)}{detail('Gamepass', o.gamepass)}{detail('Item', o.item)}{detail('Title', o.title)}{detail('Keterangan', o.keterangan)}
      <div className="offer-detail"><span>WhatsApp</span><a href={wa} target="_blank" rel="noreferrer">{o.contact}</a></div>
      {o.adminNote && o.status !== 'pending' && <div className="offer-note">Catatan: {o.adminNote}</div>}
      {o.status === 'pending' ? (
        <div className="offer-actions">
          <div className="form-group"><label className="form-label">Harga jual final (Rp)</label>
            <input className="form-input" type="number" min={1000} step={1000} value={price} onChange={e => setPrice(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">Catatan untuk penjual (opsional)</label>
            <input className="form-input" maxLength={500} value={note} onChange={e => setNote(e.target.value)} placeholder="Mis. alasan penolakan atau info harga" /></div>
          <div className="offer-btns">
            <button className="action-btn action-done" disabled={busy} onClick={() => review('approve')}>Setujui dan tayangkan</button>
            <button className="action-btn action-cancel" disabled={busy} onClick={() => review('reject')}>Tolak</button>
            <button className="action-btn action-del" disabled={busy} onClick={remove}>Hapus</button>
          </div>
        </div>
      ) : <div className="offer-btns"><button className="action-btn action-del" onClick={remove}>Hapus</button></div>}
    </div>
  );
}

export default function OffersPanel({ offers, reload }: { offers: Offer[]; reload: () => void }) {
  const [filter, setFilter] = useState<'all' | OfferStatus>('pending');
  const list = byNewest(offers).filter(o => filter === 'all' || o.status === filter);
  return (
    <>
      <div className="admin-section-title">Pengajuan Jual Akun</div>
      <div className="admin-section-sub">Nilai akun dari pengguna. Menyetujui akan menayangkannya di halaman Akun dengan harga jual yang Anda tetapkan.</div>
      <div className="order-filters">
        {(['pending', 'approved', 'rejected', 'all'] as const).map(f => (
          <button key={f} className={`filter-btn ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {f === 'all' ? 'Semua' : f === 'pending' ? 'Menunggu' : OFFER_LABEL[f]}{f === 'pending' && offers.some(o => o.status === 'pending') ? ` (${offers.filter(o => o.status === 'pending').length})` : ''}
          </button>
        ))}
      </div>
      {list.length === 0 ? <div className="empty-state" style={{ padding: '2rem' }}><p>Tidak ada pengajuan di kategori ini.</p></div>
        : list.map(o => <OfferRow key={o.id} o={o} onDone={reload} />)}
    </>
  );
}
