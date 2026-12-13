import { useState } from 'react';
import { uploadImage } from '@/core/api/upload';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { adsApi } from '@/modules/ads/api';
import { AD_PAGES, AD_PAGE_LABEL, type Ad, type AdInput, type AdPage, type AdTarget } from '@/modules/ads/types';
import { Empty } from './shared';
import '@/modules/ads/ads.css';
import { confirmDialog } from '@/shared/components/ConfirmDialog';

// Isi form disimpan sebagai teks supaya kolom bisa dikosongkan; tanggal kosong = tanpa batas.
interface Form { image: string; title: string; target: AdTarget; page: AdPage; waText: string; sort: string; startsAt: string; expiresAt: string; active: boolean; }
const blank: Form = { image: '', title: '', target: 'none', page: 'accounts', waText: '', sort: '0', startsAt: '', expiresAt: '', active: true };

// <input type="datetime-local"> memakai jam setempat; server menyimpan milidetik.
const toLocal = (ms: number) => (ms ? new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
const fromLocal = (s: string) => (s ? new Date(s).getTime() : 0);
const fmtDate = (ms: number) => new Date(ms).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const statusOf = (a: Ad, now: number): [string, string] => {
  if (!a.active) return ['Nonaktif', 'status-cancel'];
  if (a.startsAt && now < a.startsAt) return ['Belum mulai', 'status-pending'];
  if (a.expiresAt && now > a.expiresAt) return ['Berakhir', 'status-cancel'];
  return ['Tayang', 'status-done'];
};
const targetText = (a: Ad) => (a.target === 'page' && a.page ? `Halaman ${AD_PAGE_LABEL[a.page] ?? a.page}` : a.target === 'wa' ? 'WhatsApp' : 'Tidak ke mana-mana');
const periodText = (a: Ad) => (!a.startsAt && !a.expiresAt ? 'Tanpa batas waktu' : `${a.startsAt ? fmtDate(a.startsAt) : 'Sekarang'} – ${a.expiresAt ? fmtDate(a.expiresAt) : 'Tanpa akhir'}`);

export default function AdsPanel() {
  const { notify } = useApp();
  const { data, error, reload } = usePoll(adsApi.all, [] as Ad[], [], 30000);
  const [f, setF] = useState<Form>(blank);
  const [editing, setEditing] = useState<Ad | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const now = Date.now();
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(p => ({ ...p, [k]: v }));

  const reset = () => { setF(blank); setEditing(null); setStatus(''); };
  const edit = (a: Ad) => {
    setEditing(a);
    setF({ image: a.image, title: a.title, target: a.target, page: a.page || 'accounts', waText: a.waText, sort: String(a.sort), startsAt: toLocal(a.startsAt), expiresAt: toLocal(a.expiresAt), active: a.active });
    setStatus('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const upload = async (file?: File) => {
    if (!file) return;
    try { setStatus('Mengunggah gambar...'); const url = await uploadImage(file); set('image', url); setStatus('Gambar berhasil diunggah.'); }
    catch (e) { setStatus(''); notify('Gagal mengunggah gambar: ' + (e as Error).message, 'error'); }
  };

  const save = async () => {
    const image = f.image.trim();
    if (!image) { notify('Gambar iklan wajib diisi. Unggah gambar atau tempel URL-nya.', 'error'); return; }
    if (!/^https:\/\/[^\s/]/i.test(image) && !/^\/(?!\/)\S*$/.test(image)) { notify('URL gambar harus diawali https:// (atau gunakan tombol unggah).', 'error'); return; }
    const sort = f.sort.trim() === '' ? 0 : Number(f.sort);
    if (!Number.isFinite(sort) || sort < 0 || sort > 9999) { notify('Urutan harus angka 0 sampai 9999.', 'error'); return; }
    const startsAt = fromLocal(f.startsAt), expiresAt = fromLocal(f.expiresAt);
    if (startsAt && expiresAt && expiresAt <= startsAt) { notify('Tanggal berakhir harus setelah tanggal mulai.', 'error'); return; }
    const body: AdInput = {
      image, title: f.title.trim(), target: f.target, page: f.target === 'page' ? f.page : '', waText: f.target === 'wa' ? f.waText.trim() : '',
      sort: Math.round(sort), startsAt, expiresAt, active: f.active,
    };
    setBusy(true);
    try {
      if (editing) { await adsApi.update(editing.id, body); notify('Iklan diperbarui.'); }
      else { await adsApi.create(body); notify('Iklan ditambahkan.'); }
      reset(); void reload();
    } catch (e) { notify((e as Error).message || 'Gagal menyimpan iklan.', 'error'); }
    finally { setBusy(false); }
  };
  const toggle = async (a: Ad) => {
    try { await adsApi.update(a.id, { active: !a.active }); notify(a.active ? 'Iklan dinonaktifkan.' : 'Iklan diaktifkan.'); void reload(); }
    catch (e) { notify((e as Error).message || 'Gagal mengubah status iklan.', 'error'); }
  };
  const del = async (a: Ad) => {
    if (!(await confirmDialog({ title: 'Hapus iklan', message: `Iklan${a.title ? ` "${a.title}"` : ''} akan dihapus. Untuk menghentikan sementara, gunakan Nonaktifkan.`, confirmText: 'Hapus', danger: true }))) return;
    try { await adsApi.remove(a.id); notify('Iklan dihapus.'); if (editing?.id === a.id) reset(); void reload(); } catch { notify('Gagal menghapus iklan.', 'error'); }
  };

  return (
    <>
      <div className="admin-section-title">Iklan Beranda</div>
      <div className="admin-section-sub">Slide gambar di halaman utama untuk promo, akun, atau item limited. Slide tayang berurutan dari angka urutan terkecil dan berhenti sendiri saat tanggal berakhir.</div>
      <div className="checkout-form">
        <div className="acc-form-title">{editing ? `Edit iklan${editing.title ? `: ${editing.title}` : ''}` : 'Tambah iklan'}</div>
        <div className="form-group"><label className="form-label">Gambar</label>
          <input type="file" accept="image/*" onChange={e => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
          {status && <div style={{ fontSize: '0.8rem', marginTop: '0.4rem' }}>{status}</div>}
          <div className="auth-hint" style={{ margin: '0.35rem 0 0' }}>Disarankan 1200 x 600 piksel (perbandingan 2:1). Bagian pinggir gambar dapat terpotong sedikit di layar yang berbeda.</div>
          <input className="form-input" style={{ marginTop: '0.5rem' }} value={f.image} onChange={e => set('image', e.target.value)} placeholder="atau tempel URL gambar https://..." />
          {f.image.trim() && <img className="ad-preview" src={f.image.trim()} alt="Pratinjau iklan" />}</div>
        <div className="form-group"><label className="form-label">Judul (opsional)</label>
          <input className="form-input" maxLength={80} value={f.title} onChange={e => set('title', e.target.value)} placeholder="Contoh: Akun Lv 2550 Limited" />
          <div className="auth-hint" style={{ margin: '0.35rem 0 0' }}>Tampil di bawah gambar. Kosongkan bila gambar sudah memuat teks.</div></div>
        <div className="form-group"><label className="form-label">Saat diketuk, pelanggan dibawa ke</label>
          <select className="form-input" value={f.target} onChange={e => set('target', e.target.value as AdTarget)}>
            <option value="none">Tidak ke mana-mana (hanya pengumuman)</option>
            <option value="page">Halaman di situs web</option>
            <option value="wa">WhatsApp</option>
          </select></div>
        {f.target === 'page' && (
          <div className="form-group"><label className="form-label">Halaman tujuan</label>
            <select className="form-input" value={f.page} onChange={e => set('page', e.target.value as AdPage)}>{AD_PAGES.map(p => <option key={p} value={p}>{AD_PAGE_LABEL[p]}</option>)}</select></div>
        )}
        {f.target === 'wa' && (
          <div className="form-group"><label className="form-label">Pesan WhatsApp</label>
            <textarea className="form-input" rows={3} maxLength={300} value={f.waText} onChange={e => set('waText', e.target.value)} placeholder="Contoh: Halo, saya tertarik dengan Akun Lv 2550 yang di iklan." />
            <div className="auth-hint" style={{ margin: '0.35rem 0 0' }}>Terisi otomatis di percakapan pelanggan. Kosong = pesan umum yang menyebut judul iklan. Dikirim ke nomor WhatsApp toko.</div></div>
        )}
        <div className="form-group"><label className="form-label">Urutan</label>
          <input className="form-input" type="number" min={0} max={9999} step={1} value={f.sort} onChange={e => set('sort', e.target.value)} />
          <div className="auth-hint" style={{ margin: '0.35rem 0 0' }}>Angka kecil tampil lebih dulu. Angka sama: iklan terbaru di depan.</div></div>
        <div className="form-group"><label className="form-label">Mulai tayang (opsional)</label>
          <input className="form-input" type="datetime-local" value={f.startsAt} onChange={e => set('startsAt', e.target.value)} /></div>
        <div className="form-group"><label className="form-label">Berakhir (opsional)</label>
          <input className="form-input" type="datetime-local" value={f.expiresAt} onChange={e => set('expiresAt', e.target.value)} />
          <div className="auth-hint" style={{ margin: '0.35rem 0 0' }}>Cocok untuk item limited: iklan hilang sendiri saat waktunya habis.</div></div>
        <label className="promo-check"><input type="checkbox" checked={f.active} onChange={e => set('active', e.target.checked)} /> Aktif</label>
        <div className="offer-btns" style={{ marginTop: '1rem' }}>
          <button className="btn-primary" disabled={busy} onClick={save}>{busy ? 'Menyimpan...' : editing ? 'Simpan perubahan' : 'Tambah iklan'}</button>
          {editing && <button className="btn-secondary" disabled={busy} onClick={reset}>Batal</button>}
        </div>
      </div>

      <div className="table-wrapper" style={{ marginTop: '1.5rem' }}><table className="admin-table">
        {error && data.length === 0 ? <Empty cols={6} text="Gagal memuat iklan. Pastikan migrasi dan file hook backend sudah dipasang di server." />
          : data.length === 0 ? <Empty cols={6} text="Belum ada iklan" />
          : <><thead><tr><th>Gambar</th><th>Judul</th><th>Tujuan</th><th>Urutan</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>{data.map(a => {
              const [label, cls] = statusOf(a, now);
              return (
                <tr key={a.id}>
                  <td><img className="ad-thumb" src={a.image} alt="" loading="lazy" /></td>
                  <td>{a.title || '—'}<div className="order-date">{periodText(a)}</div></td>
                  <td>{targetText(a)}</td>
                  <td>{a.sort}</td>
                  <td><span className={`status-badge ${cls}`}>{label}</span></td>
                  <td>
                    <button className="action-btn action-process" onClick={() => edit(a)}>Edit</button>
                    <button className="action-btn action-cancel" onClick={() => void toggle(a)}>{a.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
                    <button className="action-btn action-del" onClick={() => void del(a)}>Hapus</button>
                  </td>
                </tr>);
            })}</tbody></>}
      </table></div>
    </>
  );
}
