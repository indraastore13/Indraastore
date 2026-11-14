import { useEffect, useRef, useState } from 'react';
import { uploadImage } from '@/core/api/upload';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { byNewest } from '@/core/lib/format';
import { testimoniApi } from './api';
import TestiCard from './components/TestiCard';
import type { Testimoni as T } from './types';

interface Props { onOpen: (t: T) => void; onPhoto: (t: T) => void; }
const blank = { layanan: '', rating: '5', pesan: '' };

export default function TestimoniPage({ onOpen, onPhoto }: Props) {
  const { user, navigate, notify } = useApp();
  const { data, reload } = usePoll(() => testimoniApi.list(), [] as T[], []);
  const [f, setF] = useState(blank);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pick = (files: FileList | null) => {
    const picked = files?.[0];
    if (input.current) input.current.value = '';
    if (!picked) return;
    if (!picked.type.startsWith('image/')) { notify('File harus berupa gambar.', 'error'); return; }
    setFile(picked);
  };

  const submit = async () => {
    if (!user) { notify('Masuk terlebih dahulu untuk mengirim testimoni.', 'error'); navigate('auth'); return; }
    const layanan = f.layanan.trim();
    const pesan = f.pesan.trim();
    if (!layanan) { notify('Layanan wajib diisi.', 'error'); return; }
    if (!pesan) { notify('Isi testimoni tidak boleh kosong.', 'error'); return; }
    if (pesan.length > 500) { notify('Testimoni maksimal 500 karakter.', 'error'); return; }
    setBusy(true);
    try {
      const foto = file ? await uploadImage(file) : '';
      await testimoniApi.submit({ layanan, rating: f.rating, pesan, foto });
      notify('Testimoni terkirim.');
      setF(blank); setFile(null); void reload();
    } catch (e) { notify((e as Error).message || 'Gagal mengirim testimoni.', 'error'); }
    finally { setBusy(false); }
  };

  return (
    <div className="orders-page">
      <div className="page-title">Testimoni</div>
      <div className="page-subtitle">Ulasan dari pelanggan.</div>
      <div className="testi-grid">
        {data.length === 0 && <div className="empty-state" style={{ gridColumn: '1/-1' }}><p>Belum ada testimoni.</p></div>}
        {byNewest(data).map(t => <TestiCard key={t.id} t={t} onOpen={onOpen} onPhoto={onPhoto} />)}
      </div>
      <div className="checkout-form form-block">
        <div className="form-heading">Tulis testimoni</div>
        <div className="form-group"><label className="form-label">Layanan</label>
          <input className="form-input" maxLength={200} value={f.layanan} onChange={e => setF({ ...f, layanan: e.target.value })} placeholder="Contoh: Joki level" /></div>
        <div className="form-group"><label className="form-label">Rating</label>
          <select className="form-input" value={f.rating} onChange={e => setF({ ...f, rating: e.target.value })}>
            {[5, 4, 3, 2, 1].map(r => <option key={r} value={r}>{r} dari 5</option>)}
          </select></div>
        <div className="form-group"><label className="form-label">Ulasan</label>
          <textarea className="form-input" rows={3} maxLength={500} value={f.pesan} onChange={e => setF({ ...f, pesan: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Foto (opsional)</label>
          {preview ? (
            <div className="upload-preview">
              <img src={preview} alt="Pratinjau foto" />
              <button type="button" className="btn-link" onClick={() => setFile(null)}>Hapus foto</button>
            </div>
          ) : (
            <label className="upload-box">
              <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e => pick(e.target.files)} />
              Pilih gambar
            </label>
          )}</div>
        <button className="form-submit" disabled={busy} onClick={submit}>{busy ? 'Mengirim...' : 'Kirim'}</button>
      </div>
    </div>
  );
}
