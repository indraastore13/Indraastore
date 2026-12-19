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
import Icon from '@/shared/components/Icons';
import '@/modules/orders/orders2.css';
import './cart2.css';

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
    <div className="cart-page ck-page">
      <div className="page-title">Keranjang</div>
      <div className="page-subtitle">Periksa pesanan sebelum melanjutkan</div>
      {items.length === 0 ? (
        <div className="empty-state"><p>Keranjang Anda kosong.</p>
          <button className="btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('services')}>Lihat Layanan</button></div>
      ) : (
        <div className="od-columns">
          <div className="od-main">
            <section className="od-card">
              <h2>Informasi Pesanan</h2>
              <div className="od-shop"><strong><Icon name="bag" size={20} />Indraa Store</strong></div>
              {items.map(c => (
                <div className="ck-item" key={c.id}>
                  <span className="od-thumb"><Icon name={c.category === 'fruit' ? 'fruit' : 'bolt'} size={28} /></span>
                  <div className="ck-item-info">
                    <strong>{c.name}</strong>
                    <span>{c.badge || c.tag || c.category}{c.qty > 1 ? ` · ${fmt(c.price)} × ${c.qty}` : ''}</span>
                    <button type="button" className="ck-remove" onClick={() => onRemove(c.id)}>Hapus</button>
                  </div>
                  <div className="ck-item-end">
                    <strong>{fmt(c.price * c.qty)}</strong>
                    {allowsQty(c.category) && <QtyStepper value={c.qty} label={`Jumlah ${c.name}`} onChange={n => onSetQty(c.id, n)} />}
                  </div>
                </div>
              ))}
            </section>
            <section className="od-card">
              <h2>Data Pesanan</h2>
              {!needsCreds && (
                <div className="form-group">
                  <label className="form-label" htmlFor="ck-ingame">Username Roblox (tujuan pengiriman)</label>
                  <input id="ck-ingame" className="form-input" maxLength={32} value={ingame} onChange={e => setIngame(e.target.value)} placeholder="Username Roblox" />
                </div>
              )}
              <div className="form-group">
                <label className="form-label" htmlFor="ck-note">Catatan Tambahan (Opsional)</label>
                <textarea id="ck-note" className="form-input" rows={2} maxLength={500} value={note} onChange={e => setNote(e.target.value)} placeholder="Opsional. Jangan tulis kata sandi atau kode akun di sini." />
              </div>
            </section>
            {needsCreds && (
              <section className="od-card">
                <h2>Data akun untuk joki</h2>
                <CredsForm value={creds} onChange={setCreds} disabled={busy} />
                <label className="creds-agree">
                  <input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} />
                  <span>Saya mengizinkan toko menyimpan data akun ini (terenkripsi) selama pesanan berjalan.</span>
                </label>
                <a className="btn-link" href="/syarat" target="_blank" rel="noopener">Baca Syarat dan Privasi</a>
              </section>
            )}
          </div>

          <div className="od-aside">
            <section className="od-card ck-promo">
              <h2>Kode Promo</h2>
              {promo ? (
                <div className="promo-applied"><span>Kode <strong>{promo.code}</strong> dipakai, hemat {fmt(promo.discount)}</span><button type="button" className="remove-btn" onClick={removePromo}>Hapus</button></div>
              ) : (
                <div className="promo-row">
                  <input id="promo-code" className="form-input" maxLength={24} autoCapitalize="characters" autoComplete="off" value={promoInput} placeholder="Masukkan kode promo" aria-label="Kode promo"
                    onChange={e => { setPromoInput(e.target.value.toUpperCase()); setPromoMsg(''); }} onKeyDown={e => { if (e.key === 'Enter') void applyPromo(); }} />
                  <button type="button" className="btn-secondary" disabled={promoBusy || !promoInput.trim()} onClick={applyPromo}>{promoBusy ? 'Memeriksa...' : 'Pakai'}</button>
                </div>
              )}
              {promoMsg && <div className="promo-msg" role="alert">{promoMsg}</div>}
            </section>
            <section className="od-card">
              <h2>Detail Pembayaran</h2>
              <dl className="od-pay">
                <div><dt>Konfirmasi Pembayaran</dt><dd>WhatsApp</dd></div>
                <div><dt>Total Pesanan</dt><dd>{fmt(shownSubtotal)}</dd></div>
                {promo && <div className="od-discount"><dt>Promo {promo.code}</dt><dd>−{fmt(promo.discount)}</dd></div>}
                <div><dt>Biaya Layanan</dt><dd>Rp 0</dd></div>
                <div className="od-total"><dt>Total Pembayaran</dt><dd>{fmt(total)}</dd></div>
              </dl>
              <button className="btn-primary ck-submit" onClick={open}>Pesan</button>
              <p className="ck-note">Pembayaran dikonfirmasi lewat WhatsApp bersama admin setelah pesanan dibuat. <a href="/syarat" target="_blank" rel="noopener">Syarat dan Privasi</a></p>
            </section>
          </div>
        </div>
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
