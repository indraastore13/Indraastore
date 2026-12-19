import { useApp } from '@/core/context';
import { fmt } from '@/core/lib/format';
import { waUrl } from '@/core/lib/contact';
import Icon from '@/shared/components/Icons';
import { OrderStepper } from './OrderStepper';
import { orderLabel } from '../label';
import type { Order, Status } from '../types';

const HEADING: Record<Status, [string, string]> = {
  pending: ['Menunggu Konfirmasi', 'Pembayaran dikonfirmasi lewat WhatsApp. Lanjutkan chat dengan admin bila belum.'],
  process: ['Sedang Diproses', 'Pesanan Anda sedang dikerjakan admin.'],
  done: ['Pesanan Selesai', 'Terima kasih telah berbelanja. Mohon berikan ulasan untuk membantu pembeli lain.'],
  cancel: ['Pesanan Dibatalkan', 'Pesanan ini sudah dibatalkan.'],
};

interface Props {
  order: Order;
  canReorder: boolean;
  onBack: () => void;
  onCancel: () => void;
  onReview: () => void;
  onReorder: () => void;
  onCreds: () => void;
}

export default function OrderDetail({ order: o, canReorder, onBack, onCancel, onReview, onReorder, onCreds }: Props) {
  const { navigate, notify } = useApp();
  const code = o.code || o.id;
  const [title, hint] = HEADING[o.status];
  const subtotal = o.price + o.discount;
  const running = o.status === 'pending' || o.status === 'process';
  const chat = waUrl(`Halo Indraa Store, saya ingin menanyakan pesanan ${code} (${orderLabel(o)}).`);
  const complaint = waUrl(`Halo Indraa Store, saya ingin mengajukan komplain untuk pesanan ${code} (${orderLabel(o)}).`);
  const time = o.createdAtMs ? new Date(o.createdAtMs).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' }) : o.date;

  const copy = async () => {
    try { await navigator.clipboard.writeText(code); notify('Nomor pesanan disalin.'); }
    catch { notify('Gagal menyalin nomor pesanan.', 'error'); }
  };

  return (
    <>
      <div className="od-head">
        <button className="od-back" onClick={onBack} aria-label="Kembali ke daftar pesanan"><Icon name="arrow" size={20} /></button>
        <h1>Detail Pesanan</h1>
      </div>
      <div className="od-columns">
        <div className="od-main">
          <section className={`od-card od-status od-${o.status}`}>
            <h2>{title}</h2>
            <p>{hint}</p>
            {o.accountId && o.status === 'pending' && <p>Akun ditahan 15 menit sejak pesanan dibuat. Bila tidak dilanjutkan, pesanan dibatalkan otomatis.</p>}
            <OrderStepper status={o.status} />
            <dl className="od-rows">
              <div><dt>Nomor Pesanan</dt><dd>{code} <button className="od-copy" onClick={copy}>Salin</button></dd></div>
              <div><dt>Waktu Transaksi</dt><dd>{time}</dd></div>
            </dl>
            <div className="od-actions">
              {o.status === 'pending' && <button className="od-btn od-danger" onClick={onCancel}>Batalkan Pesanan</button>}
              {o.hasCreds && running && <button className="od-btn" onClick={onCreds}>Perbarui Data Akun</button>}
              {running && <a className="od-btn od-primary" target="_blank" rel="noreferrer" href={chat}>Hubungi Admin</a>}
              {o.status === 'done' && <a className="od-btn" target="_blank" rel="noreferrer" href={complaint}>Ajukan Komplain</a>}
              {!o.accountId && (o.status === 'done' || o.status === 'cancel') &&
                <button className="od-btn" disabled={!canReorder} title={canReorder ? '' : 'Layanan ini sedang tidak tersedia'} onClick={onReorder}>Pesan Lagi</button>}
              {o.status === 'done' && <button className="od-btn od-primary" onClick={onReview}>Beri Ulasan</button>}
            </div>
          </section>

          <section className="od-card">
            <h2>Pesanan Saya</h2>
            <div className="od-shop">
              <strong><Icon name="bag" size={20} />Indraa Store</strong>
              <a className="od-btn od-small" target="_blank" rel="noreferrer" href={chat}><Icon name="chat" size={16} />Chat</a>
            </div>
            <div className="od-item">
              <div className="od-product">
                <span className="od-thumb"><Icon name={o.accountId ? 'user' : 'fruit'} size={28} /></span>
                <div>
                  <strong>{o.service}</strong>
                  <span>{fmt(Math.round(subtotal / (o.qty || 1)))} × {o.qty || 1}</span>
                </div>
              </div>
              <dl className="od-rows">
                <div><dt>Username Roblox</dt><dd>{o.ingame}</dd></div>
                {o.note && <div><dt>Catatan</dt><dd>{o.note}</dd></div>}
              </dl>
            </div>
          </section>
        </div>

        <div className="od-aside">
          <section className="od-card">
            <h2>Detail Pembayaran</h2>
            <dl className="od-pay">
              <div><dt>Konfirmasi Pembayaran</dt><dd>WhatsApp</dd></div>
              <div><dt>Total Pesanan</dt><dd>{fmt(subtotal)}</dd></div>
              {o.discount > 0 && <div className="od-discount"><dt>Promo {o.promoCode}</dt><dd>−{fmt(o.discount)}</dd></div>}
              <div className="od-total"><dt>Total Pembayaran</dt><dd>{fmt(o.price)}</dd></div>
            </dl>
          </section>
          <section className="od-card od-helpbox">
            <p>Butuh bantuan terkait pesanan ini?</p>
            <button className="od-btn" onClick={() => navigate('help')}>Pusat Bantuan</button>
          </section>
        </div>
      </div>
    </>
  );
}
