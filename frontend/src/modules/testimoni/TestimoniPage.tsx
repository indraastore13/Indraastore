import { useState } from 'react';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { byNewest } from '@/core/lib/format';
import { testimoniApi } from './api';
import TestiCard from './components/TestiCard';
import type { Testimoni as T } from './types';

interface Props { onOpen: (t: T) => void; onPhoto: (t: T) => void; }

export default function TestimoniPage({ onOpen, onPhoto }: Props) {
  const { user, navigate, notify } = useApp();
  const { data, reload } = usePoll(() => testimoniApi.list(), [] as T[], []);
  const [f, setF] = useState({ layanan: '', rating: '5', pesan: '' });

  const submit = async () => {
    if (!user) { notify('Silakan masuk terlebih dahulu untuk mengirim testimoni.', 'error'); navigate('auth'); return; }
    const pesan = f.pesan.trim();
    if (!pesan) { notify('Isi testimoni tidak boleh kosong.', 'error'); return; }
    if (pesan.length > 500) { notify('Testimoni maksimal 500 karakter.', 'error'); return; }
    try { await testimoniApi.submit({ layanan: f.layanan.trim(), rating: f.rating, pesan }); notify('Testimoni berhasil dikirim.'); void reload(); setF({ layanan: '', rating: '5', pesan: '' }); }
    catch { notify('Gagal mengirim testimoni.', 'error'); }
  };

  return (
    <div className="orders-page">
      <div className="page-title">Testimoni Pelanggan</div>
      <div className="page-subtitle">Testimoni dari pelanggan yang telah menggunakan jasa kami</div>
      <div className="testi-grid">
        {data.length === 0 && <div className="empty-state" style={{ gridColumn: '1/-1' }}><p>Belum ada testimoni.</p></div>}
        {byNewest(data).map(t => <TestiCard key={t.id} t={t} onOpen={onOpen} onPhoto={onPhoto} />)}
      </div>
      <div className="checkout-form" style={{ marginTop: '2rem' }}>
        <div style={{ fontWeight: 700, marginBottom: '0.85rem' }}>Tulis Testimoni Anda</div>
        <div className="form-group"><label className="form-label">Layanan yang digunakan</label>
          <input className="form-input" value={f.layanan} onChange={e => setF({ ...f, layanan: e.target.value })} placeholder="Contoh: Joki Godhuman" /></div>
        <div className="form-group"><label className="form-label">Rating</label>
          <select className="form-input" value={f.rating} onChange={e => setF({ ...f, rating: e.target.value })}>
            {[5, 4, 3, 2, 1].map(r => <option key={r} value={r}>{'★'.repeat(r)}</option>)}
          </select></div>
        <div className="form-group"><label className="form-label">Ulasan</label>
          <textarea className="form-input" rows={3} maxLength={500} value={f.pesan} onChange={e => setF({ ...f, pesan: e.target.value })} placeholder="Pelayanan cepat, ramah, dan aman..." /></div>
        <button className="form-submit" onClick={submit}>Kirim Testimoni</button>
      </div>
    </div>
  );
}
