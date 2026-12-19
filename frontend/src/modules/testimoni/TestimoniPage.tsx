import { useEffect, useRef, useState } from 'react';
import { uploadImage } from '@/core/api/upload';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { byNewest } from '@/core/lib/format';
import { takeReviewDraft } from '@/core/lib/handoff';
import Modal from '@/shared/components/Modal';
import SkeletonCards from '@/shared/components/Skeleton';
import Icon from '@/shared/components/Icons';
import { confirmDialog } from '@/shared/components/ConfirmDialog';
import { testimoniApi } from './api';
import RatingSummary from './components/RatingSummary';
import ReviewFields from './components/ReviewFields';
import './review.css';
import TestiCard from './components/TestiCard';
import type { Testimoni as T } from './types';

interface Props { onOpen: (t: T) => void; onPhoto: (t: T) => void; }
const blank = { layanan: '', rating: '', pesan: '', topics: [] as string[] };

export default function TestimoniPage({ onOpen, onPhoto }: Props) {
  const { user, navigate, notify } = useApp();
  const { data, error, loaded, reload } = usePoll(() => testimoniApi.list(), [] as T[], []);
  const loadFailed = loaded && !!error && data.length === 0; // gagal memuat dan belum ada data lama untuk ditampilkan
  const [formOpen, setFormOpen] = useState(false);
  const [f, setF] = useState(blank);
  const [file, setFile] = useState<File | null>(null);
  // Mode ubah: testimoni yang sedang diedit, dan foto lamanya (tetap dipakai bila tidak diganti atau dihapus).
  const [editing, setEditing] = useState<T | null>(null);
  const [oldFoto, setOldFoto] = useState('');
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  // Datang dari Pesanan: nama layanan sudah pasti, jadi ditampilkan sebagai ringkasan, bukan kolom isian.
  const [locked, setLocked] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  // Datang dari tombol "Beri ulasan" di Pesanan: formulir langsung terbuka dengan nama layanan terisi.
  useEffect(() => {
    const draft = takeReviewDraft();
    if (draft && user) { setF({ ...blank, layanan: draft.slice(0, 200) }); setLocked(true); setFormOpen(true); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const openForm = () => {
    if (!user) { notify('Masuk terlebih dahulu untuk membuat testimoni.', 'error'); navigate('auth'); return; }
    setEditing(null); setOldFoto(''); setFile(null); setF(blank); setLocked(false);
    setFormOpen(true);
  };
  const openEdit = (t: T) => {
    setEditing(t); setOldFoto(t.foto || ''); setFile(null); setLocked(false);
    setF({ layanan: t.layanan || '', rating: String(t.rating || ''), pesan: t.pesan, topics: [] });
    setFormOpen(true);
  };
  const closeForm = () => { if (!busy) { setFormOpen(false); setEditing(null); } };
  const removeMine = async (t: T) => {
    if (!(await confirmDialog({ title: 'Hapus testimoni', message: 'Testimoni Anda akan dihapus dan tidak dapat dikembalikan.', confirmText: 'Hapus', danger: true, cancelText: 'Kembali' }))) return;
    try { await testimoniApi.remove(t.id); notify('Testimoni dihapus.'); void reload(); }
    catch (e) { notify((e as Error).message || 'Gagal menghapus testimoni.', 'error'); }
  };

  const canSend = !!f.rating && !!f.layanan.trim() && (editing ? (f.topics.length > 0 || !!f.pesan.trim()) : f.topics.length > 0);

  const pick = (files: FileList | null) => {
    const picked = files?.[0];
    if (input.current) input.current.value = '';
    if (!picked) return;
    if (!picked.type.startsWith('image/')) { notify('File harus berupa gambar.', 'error'); return; }
    setFile(picked);
  };

  const submit = async () => {
    const layanan = f.layanan.trim();
    const pesan = [f.topics.length ? `${f.topics.join(', ')}.` : '', f.pesan.trim()].filter(Boolean).join(' ');
    if (!layanan) { notify('Layanan wajib diisi.', 'error'); return; }
    if (!f.rating) { notify('Pilih rating terlebih dahulu.', 'error'); return; }
    if (!pesan) { notify('Isi testimoni tidak boleh kosong.', 'error'); return; }
    if (pesan.length > 500) { notify('Testimoni maksimal 500 karakter.', 'error'); return; }
    setBusy(true);
    try {
      const foto = file ? await uploadImage(file) : oldFoto;
      if (editing) {
        await testimoniApi.updateMine(editing.id, { layanan, rating: f.rating, pesan, foto });
        notify('Testimoni diperbarui.');
      } else {
        await testimoniApi.submit({ layanan, rating: f.rating, pesan, foto });
        notify('Testimoni terkirim.');
      }
      setF(blank); setFile(null); setOldFoto(''); setEditing(null); setFormOpen(false); void reload();
    } catch (e) { notify((e as Error).message || 'Gagal mengirim testimoni.', 'error'); }
    finally { setBusy(false); }
  };

  return (
    <div className="orders-page">
      <div className="page-title">Testimoni</div>
      <div className="page-subtitle">Ulasan dari pelanggan.</div>
      {loaded && <RatingSummary items={data} />}
      <div className="testi-toolbar">
        <button className="btn-primary" onClick={openForm}>Buat Testimoni</button>
      </div>
      <div className="testi-grid">
        {!loaded && <SkeletonCards kind="testi" count={6} />}
        {loadFailed && (
          <div className="empty-state" style={{ gridColumn: '1/-1' }} role="alert">
            <p>Gagal memuat testimoni. Periksa koneksi internet Anda lalu coba lagi.</p>
            <button className="btn-primary" style={{ marginTop: '1rem' }} onClick={() => void reload()}>Coba lagi</button>
          </div>
        )}
        {loaded && !loadFailed && data.length === 0 && <div className="empty-state" style={{ gridColumn: '1/-1' }}><p>Belum ada testimoni.</p></div>}
        {byNewest(data).map(t => {
          const mine = !!user && !!t.uid && t.uid === user.uid;
          return <TestiCard key={t.id} t={t} onOpen={onOpen} onPhoto={onPhoto} onEdit={mine ? openEdit : undefined} onDelete={mine ? removeMine : undefined} />;
        })}
      </div>

      <Modal open={formOpen} onClose={closeForm} className="testi-form-box" label="Tulis testimoni">
        <div className="modal-title">{editing ? 'Ubah Testimoni' : 'Buat Testimoni'}</div>
        {locked ? (
          <div className="rv-product"><span className="od-thumb"><Icon name="bag" size={24} /></span><div><strong>{f.layanan}</strong><span>Indraa Store</span></div></div>
        ) : (
          <div className="form-group"><label className="form-label">Layanan</label>
            <input className="form-input" maxLength={200} value={f.layanan} onChange={e => setF({ ...f, layanan: e.target.value })} placeholder="Contoh: Joki level" /></div>
        )}
        <ReviewFields rating={Number(f.rating) || 0} topics={f.topics} comment={f.pesan} maxComment={editing ? 500 : 140} needTopic={!editing}
          onRating={n => setF(p => ({ ...p, rating: String(n) }))} onTopics={tp => setF(p => ({ ...p, topics: tp }))} onComment={s => setF(p => ({ ...p, pesan: s }))} />
        <div className="form-group"><label className="form-label">Foto (opsional)</label>
          {preview || oldFoto ? (
            <div className="upload-preview">
              <img src={preview || oldFoto} alt="Pratinjau foto" />
              <button type="button" className="btn-link" onClick={() => { setFile(null); setOldFoto(''); }}>Hapus foto</button>
            </div>
          ) : (
            <label className="upload-box">
              <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e => pick(e.target.files)} />
              Pilih gambar
            </label>
          )}</div>
        <div className="rv-foot">
          <span>Ulasan ditampilkan di halaman Testimoni.</span>
          <button className="modal-btn modal-confirm" disabled={busy || !canSend} onClick={submit}>{busy ? (editing ? 'Menyimpan...' : 'Mengirim...') : (editing ? 'Simpan' : 'Kirim Ulasan')}</button>
        </div>
      </Modal>
    </div>
  );
}
