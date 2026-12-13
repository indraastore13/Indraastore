import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/core/context';
import { fmt } from '@/core/lib/format';
import Modal from '@/shared/components/Modal';
import { promoApi } from '@/modules/promo/api';
import type { PromoCheck } from '@/modules/promo/types';
import { allowsQty } from '@/modules/services/data/qty';
import QtyStepper from './QtyStepper';
import type { CartItem } from './useCart';
import CredsForm from '@/modules/orders/components/CredsForm';
import { cleanCreds, credsError, emptyCreds } from '@/modules/orders/creds';
import type { Creds } from '@/modules/orders/types';

interface Props { items: CartItem[]; onRemove: (id: number) => void;
  onSetQty: (id: number, qty: number) => void; onCheckout: (ingame: string, note: string, promo?: string, creds?: Creds) => Promise<void>; }

export default function CartPage({ items, onRemove, onSetQty, onCheckout }: Props) {
  const { navigate, notify, user } = useApp();
  const [ingame, setIngame] = useState(user?.ingame || '');
  const [note, setNote] = useState('');
  const [creds, setCreds] = useState<Creds>(emptyCreds);
  const [agree, setAgree] = useState(false);
  // Layanan joki (selain buah) butuh akses akun; pembelian buah saja tidak.
  const needsCreds = items.some(c => c.category !== 'fruit');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const subtotal = items.reduce((s, c) => s + c.price * c.qty, 0);
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<PromoCheck | null>(null);
  const [promoMsg, setPromoMsg] = useState('');
  const [promoBusy, setPromoBusy] = useState(false);
  // Potongan dihitung server untuk isi keranjang tertentu; bila isi keranjang berubah, kode perlu diterapkan lagi.
  const cartKey = items.map(c => `${c.id}x${c.qty}`).join(',');
  const lastKey = useRef(cartKey);
  useEffect(() => {
    if (lastKey.current === cartKey) return;
    lastKey.current = cartKey;
    setPromo(prev => { if (prev) setPromoMsg('Isi keranjang berubah. Terapkan kode promo lagi.'); return null; });
  }, [cartKey]);
  const total = promo ? promo.total : subtotal;
  const shownSubtotal = promo ? promo.subtotal : subtotal;

  const applyPromo = async () => {
    const code = promoInput.trim();
    if (!code) { setPromoMsg('Masukkan kode promo.'); return; }
    setPromoBusy(true); setPromoMsg('');
    try {
      const r = await promoApi.check(code, items.map(c => ({ serviceId: c.id, qty: c.qty })));
      setPromo(r); setPromoInput(r.code);
    } catch (e) { setPromo(null); setPromoMsg((e as Error).message || 'Kode promo tidak dapat digunakan.'); }
    finally { setPromoBusy(false); }
  };
  const removePromo = () => { setPromo(null); setPromoInput(''); setPromoMsg(''); };

  const open = () => {
    // Joki: username Roblox diambil dari data akun. Buah saja: username tujuan pengiriman diisi terpisah.
    if (!needsCreds && !ingame.trim()) { notify('Username Roblox wajib diisi.', 'error'); return; }
    if (needsCreds) {
      const err = credsError(creds);
      if (err) { notify(err, 'error'); return; }
      if (!agree) { notify('Centang persetujuan penyimpanan data akun terlebih dahulu.', 'error'); return; }
    }
    setConfirm(true);
  };
  const submit = async () => {
    setBusy(true);
    try { const cc = needsCreds ? cleanCreds(creds) : undefined; await onCheckout(cc ? cc.username : ingame.trim(), note.trim(), promo?.code, cc); setCreds(emptyCreds()); setAgree(false); } finally { setBusy(false); setConfirm(false); }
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
              <div className="cart-item-info"><div className="cart-item-name">{c.name}</div><div className="cart-item-desc">{c.badge || c.tag || c.category}{c.qty > 1 ? ` · ${fmt(c.price)} × ${c.qty}` : ''}</div></div>
              {allowsQty(c.category) && <QtyStepper value={c.qty} label={`Jumlah ${c.name}`} onChange={n => onSetQty(c.id, n)} />}
              <div className="cart-item-price">{fmt(c.price * c.qty)}</div>
              <button className="remove-btn" onClick={() => onRemove(c.id)}>Hapus</button>
            </div>
          ))}
          <div className="cart-summary">
            <div className="cart-summary-row"><span>Subtotal</span><span>{fmt(shownSubtotal)}</span></div>
            {promo && <div className="cart-summary-row promo-row-saved"><span>Promo {promo.code}</span><span>−{fmt(promo.discount)}</span></div>}
            <div className="cart-summary-row"><span>Biaya Layanan</span><span>Rp 0</span></div>
            <div className="cart-summary-row total"><span>Total Pembayaran</span><span>{fmt(total)}</span></div>
          </div>
          <div className="promo-box">
            <label className="form-label" htmlFor="promo-code">Kode promo</label>
            {promo ? (
              <div className="promo-applied"><span>Kode <strong>{promo.code}</strong> dipakai, hemat {fmt(promo.discount)}</span><button type="button" className="remove-btn" onClick={removePromo}>Hapus</button></div>
            ) : (
              <div className="promo-row">
                <input id="promo-code" className="form-input" maxLength={24} autoCapitalize="characters" autoComplete="off" value={promoInput} placeholder="Punya kode promo?"
                  onChange={e => { setPromoInput(e.target.value.toUpperCase()); setPromoMsg(''); }} onKeyDown={e => { if (e.key === 'Enter') void applyPromo(); }} />
                <button type="button" className="btn-secondary" disabled={promoBusy || !promoInput.trim()} onClick={applyPromo}>{promoBusy ? 'Memeriksa...' : 'Pakai'}</button>
              </div>
            )}
            {promoMsg && <div className="promo-msg" role="alert">{promoMsg}</div>}
          </div>
          <div className="checkout-form checkout-note">
            {!needsCreds && (
              <div className="form-group" style={{ marginTop: '1.25rem' }}>
                <label className="form-label">Username Roblox (tujuan pengiriman buah)</label>
                <input className="form-input" maxLength={32} value={ingame} onChange={e => setIngame(e.target.value)} placeholder="Username Roblox" />
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Catatan Tambahan (Opsional)</label>
              <textarea className="form-input" rows={2} maxLength={500} value={note} onChange={e => setNote(e.target.value)} placeholder="Opsional. Jangan tulis kata sandi atau kode akun di sini." />
            </div>
          </div>
          {needsCreds && (
            <div className="checkout-form">
              <div className="page-subtitle" style={{ marginTop: '1.25rem' }}>Data akun untuk joki</div>
              <CredsForm value={creds} onChange={setCreds} disabled={busy} />
              <label className="creds-agree">
                <input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} />
                <span>Saya mengizinkan toko menyimpan data akun ini (terenkripsi) selama pesanan berjalan.</span>
              </label>
              <a className="btn-link" href="/syarat" target="_blank" rel="noopener">Baca Syarat dan Privasi</a>
            </div>
          )}
          <button className="btn-primary" style={{ width: '100%', padding: '1rem' }} onClick={open}>Pesan</button>
        </>
      )}
      <Modal open={confirm} onClose={() => !busy && setConfirm(false)} label="Konfirmasi pesanan">
        <div className="modal-title">Konfirmasi Pesanan</div>
        {items.map(c => <div className="cart-summary-row" key={c.id}><span>{c.name}{c.qty > 1 ? ` ×${c.qty}` : ''}</span><span>{fmt(c.price * c.qty)}</span></div>)}
        {promo && <div className="cart-summary-row promo-row-saved"><span>Promo {promo.code}</span><span>−{fmt(promo.discount)}</span></div>}
        <div className="cart-summary-row total"><span>Total</span><span>{fmt(total)}</span></div>
        <div className="modal-btns">
          <button className="modal-btn modal-cancel" disabled={busy} onClick={() => setConfirm(false)}>Batal</button>
          <button className="modal-btn modal-confirm" disabled={busy} onClick={submit}>{busy ? 'Memproses...' : 'Konfirmasi Pesan'}</button>
        </div>
      </Modal>
    </div>
  );
}
