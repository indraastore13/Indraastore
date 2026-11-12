import { useState } from 'react';
import { uploadImage } from '@/core/api/upload';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { byNewest } from '@/core/lib/format';
import { testimoniApi } from '@/modules/testimoni/api';
import type { Testimoni, TestimoniInput } from '@/modules/testimoni/types';
import { Empty } from './shared';

const blankT: TestimoniInput = { nama: '', layanan: '', rating: '5', foto: '', pesan: '' };

export default function TestimoniPanel() {
  const { notify } = useApp();
  const { data, reload } = usePoll(() => testimoniApi.list(), [] as Testimoni[], []);
  const [f, setF] = useState<TestimoniInput>(blankT);
  const [editing, setEditing] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const run = async (fn: () => Promise<unknown>, ok: string, fail: string) => { try { await fn(); notify(ok); void reload(); } catch { notify(fail, 'error'); } };
  const upload = async (file?: File) => {
    if (!file) return;
    try { setStatus('Mengunggah foto...'); const url = await uploadImage(file); setF(p => ({ ...p, foto: url })); setStatus('Foto berhasil diunggah.'); notify('Foto testimoni berhasil diunggah.'); }
    catch (e) { setStatus(''); notify('Gagal mengunggah foto: ' + (e as Error).message, 'error'); }
  };
  const save = async () => {
    if (!f.nama.trim() || !f.pesan.trim()) { notify('Nama dan isi testimoni wajib diisi.', 'error'); return; }
    await run(async () => { editing ? await testimoniApi.update(editing, f) : await testimoniApi.createByAdmin(f); setF(blankT); setEditing(null); setStatus(''); },
      editing ? 'Testimoni berhasil diperbarui.' : 'Testimoni berhasil ditambahkan.', 'Gagal menyimpan testimoni. Periksa izin admin atau koneksi.');
  };
  return (
    <>
      <div className="admin-section-title">Kelola Testimoni</div>
      <div className="admin-section-sub">Testimoni dikirim langsung oleh pengguna dan tampil otomatis di halaman publik. Admin dapat menambah, mengedit, atau menghapus testimoni.</div>
      <div className="checkout-form">
        <div className="acc-form-title">{editing ? 'Edit Testimoni: ' + f.nama : 'Tambah Testimoni Baru'}</div>
        <div className="form-group"><label className="form-label">Nama Pelanggan</label><input className="form-input" value={f.nama} onChange={e => setF({ ...f, nama: e.target.value })} placeholder="Contoh: Budi Santoso" /></div>
        <div className="form-group"><label className="form-label">Layanan yang Dipesan</label><input className="form-input" value={f.layanan} onChange={e => setF({ ...f, layanan: e.target.value })} placeholder="Contoh: Joki Level 1-700" /></div>
        <div className="form-group"><label className="form-label">Rating (1-5)</label>
          <select className="form-input" value={String(f.rating)} onChange={e => setF({ ...f, rating: e.target.value })}>{[5, 4, 3, 2, 1].map(r => <option key={r} value={r}>{'★'.repeat(r)}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Unggah Foto Pelanggan (opsional)</label>
          <input type="file" accept="image/*" onChange={e => { void upload(e.target.files?.[0]); e.target.value = ''; }} />{status && <div style={{ fontSize: '0.8rem', marginTop: '0.4rem' }}>{status}</div>}</div>
        <div className="form-group"><label className="form-label">URL Foto Pelanggan (terisi otomatis setelah unggah, atau isi manual)</label><input className="form-input" value={f.foto} onChange={e => setF({ ...f, foto: e.target.value })} placeholder="https://..." /></div>
        <div className="form-group"><label className="form-label">Isi Testimoni</label><textarea className="form-input" rows={3} value={f.pesan} onChange={e => setF({ ...f, pesan: e.target.value })} placeholder="Tulis testimoni pelanggan di sini..." /></div>
        <button className="btn-primary" onClick={save}>Simpan Testimoni</button>
        {editing && <button className="btn-secondary" onClick={() => { setF(blankT); setEditing(null); }}>Batal Edit</button>}
      </div>
      <div className="admin-section-title" style={{ fontSize: '1.2rem', margin: '2rem 0 1rem' }}>Daftar Testimoni</div>
      <div className="table-wrapper"><table className="admin-table">
        {data.length === 0 ? <Empty cols={4} text="Belum ada testimoni" /> : <><thead><tr><th>Nama</th><th>Layanan</th><th>Rating</th><th>Aksi</th></tr></thead>
          <tbody>{byNewest(data).map(t => (
            <tr key={t.id}><td>{t.nama}</td><td>{t.layanan || '—'}</td><td>{'★'.repeat(Number(t.rating) || 5)}</td>
              <td>
                <button className="action-btn action-process" onClick={() => { setF({ nama: t.nama, layanan: t.layanan, rating: String(t.rating), foto: t.foto, pesan: t.pesan }); setEditing(t.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button>
                <button className="action-btn action-del" onClick={() => { if (window.confirm('Hapus testimoni ini?')) void run(() => testimoniApi.remove(t.id), 'Testimoni dihapus.', 'Gagal menghapus testimoni.'); }}>Hapus</button>
              </td></tr>))}</tbody></>}
      </table></div>
    </>
  );
}
