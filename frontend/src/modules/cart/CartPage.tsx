import { useState } from 'react';
import { useApp } from '@/core/context';
import { fmt } from '@/core/lib/format';
import Modal from '@/shared/components/Modal';
import type { Service } from '@/modules/services/types';

interface Props { items: Service[]; onRemove: (id: number) => void; onCheckout: (ingame: string, note: string) => Promise<void>; }

export default function CartPage({ items, onRemove, onCheckout }: Props) {
  const { navigate, notify, user } = useApp();
  const [ingame, setIngame] = useState(user?.ingame || '');
  const [note, setNote] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const total = items.reduce((s, c) => s + c.price, 0);

  const open = () => {
    if (!ingame.trim()) { notify('Username in-game wajib diisi.', 'error'); return; }
    setConfirm(true);
  };
  const submit = async () => {
    setBusy(true);
    try { await onCheckout(ingame.trim(), note.trim()); } finally { setBusy(false); setConfirm(false); }
  };

  return (
    <div className="cart-page">
      <div className="page-title">Keranjang</div>
      <div className="page-subtitle">Periksa pesanan sebelum checkout</div>
      {items.length === 0 ? (
        <div className="empty-state"><p>Keranjang Anda kosong.</p>
          <button className="btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('services')}>Lihat Layanan</button></div>
      ) : (
        <>
          {items.map(c => (
            <div className="cart-item" key={c.id}>
              <div className="cart-item-info"><div className="cart-item-name">{c.name}</div><div className="cart-item-desc">{c.badge || c.tag || c.category}</div></div>
              <div className="cart-item-price">{fmt(c.price)}</div>
              <button className="remove-btn" onClick={() => onRemove(c.id)}>Hapus</button>
            </div>
          ))}
          <div className="cart-summary">
            <div className="cart-summary-row"><span>Subtotal</span><span>{fmt(total)}</span></div>
            <div className="cart-summary-row"><span>Biaya Layanan</span><span>Rp 0</span></div>
            <div className="cart-summary-row total"><span>Total Pembayaran</span><span>{fmt(total)}</span></div>
          </div>
          <div className="safe-note">Harga akhir dihitung ulang oleh server saat pesanan dibuat. Setelah itu Anda diarahkan ke WhatsApp untuk konfirmasi, dan statusnya bisa dipantau di halaman Pesanan.</div>
          <div className="checkout-form checkout-note">
            <div className="form-group" style={{ marginTop: '1.25rem' }}>
              <label className="form-label">Username In-Game (Blox Fruits)</label>
              <input className="form-input" maxLength={60} value={ingame} onChange={e => setIngame(e.target.value)} placeholder="Username karakter" />
            </div>
            <div className="form-group">
              <label className="form-label">Catatan Tambahan (Opsional)</label>
              <textarea className="form-input" rows={2} maxLength={500} value={note} onChange={e => setNote(e.target.value)} placeholder="Opsional" />
            </div>
          </div>
          <button className="btn-primary" style={{ width: '100%', padding: '1rem' }} onClick={open}>Pesan</button>
        </>
      )}
      <Modal open={confirm} onClose={() => !busy && setConfirm(false)}>
        <div className="modal-title">Konfirmasi Pesanan</div>
        {items.map(c => <div className="cart-summary-row" key={c.id}><span>{c.name}</span><span>{fmt(c.price)}</span></div>)}
        <div className="cart-summary-row total"><span>Total</span><span>{fmt(total)}</span></div>
        <div className="modal-btns">
          <button className="modal-btn modal-cancel" disabled={busy} onClick={() => setConfirm(false)}>Batal</button>
          <button className="modal-btn modal-confirm" disabled={busy} onClick={submit}>{busy ? 'Memproses...' : 'Konfirmasi Pesan'}</button>
        </div>
      </Modal>
    </div>
  );
}
