import { useState } from 'react';
import { uploadImage } from '@/core/api/upload';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { byNewest, csv, fmt } from '@/core/lib/format';
import SkeletonCards from '@/shared/components/Skeleton';
import { offersApi } from '@/modules/offers/api';
import { OFFER_BADGE, OFFER_LABEL, type Offer } from '@/modules/offers/types';
import { confirmDialog } from '@/shared/components/ConfirmDialog';

const MAX_PHOTOS = 5;
const blank = { nama: '', level: '', harga: '', contact: '', gamepass: '', permanent: '', fruitInv: '', item: '', title: '', keterangan: '' };
type Form = typeof blank;

export default function SellPage() {
  const { user, navigate, notify } = useApp();
  const { data, error, loaded, reload } = usePoll(user ? offersApi.mine : null, [] as Offer[], [user?.uid]);
  const [f, setF] = useState<Form>(blank);
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);

  const field = (k: keyof Form, label: string, ph = '', type = 'text') => (
    <div className="form-group"><label className="form-label">{label}</label>
      <input className="form-input" type={type} inputMode={type === 'number' ? 'numeric' : undefined} value={f[k]} placeholder={ph} maxLength={k === 'nama' ? 200 : 2000} onChange={e => setF({ ...f, [k]: e.target.value })} /></div>
  );

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) { notify(`Maksimal ${MAX_PHOTOS} foto.`, 'error'); return; }
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of Array.from(files).slice(0, room)) urls.push(await uploadImage(file));
      setPhotos(p => [...p, ...urls]);
    } catch (e) { notify('Gagal mengunggah foto: ' + (e as Error).message, 'error'); }
    finally { setUploading(false); }
  };

  const submit = async () => {
    const level = parseInt(f.level, 10);
    const harga = parseInt(f.harga, 10);
    if (f.nama.trim().length < 3) { notify('Judul akun minimal 3 karakter.', 'error'); return; }
    if (!level || level < 1 || level > 3000) { notify('Level harus antara 1 dan 3000.', 'error'); return; }
    if (!harga || harga < 1000) { notify('Isi harga yang Anda inginkan (minimal Rp 1.000).', 'error'); return; }
    if (!/^\+?[0-9][0-9 -]{6,18}$/.test(f.contact.trim())) { notify('Nomor WhatsApp tidak valid.', 'error'); return; }
    if (photos.length === 0) { notify('Unggah minimal 1 foto akun.', 'error'); return; }
    setBusy(true);
    try {
      await offersApi.create({ nama: f.nama.trim(), level, harga, contact: f.contact.trim(), gamepass: f.gamepass.trim(), permanent: f.permanent.trim(), fruitInv: f.fruitInv.trim(), item: f.item.trim(), title: f.title.trim(), keterangan: f.keterangan.trim(), foto: photos.join(', ') });
      notify('Pengajuan terkirim. Admin akan menghubungi lewat WhatsApp.');
      setF(blank); setPhotos([]); void reload();
    } catch (e) { notify((e as Error).message || 'Gagal mengirim pengajuan.', 'error'); }
    finally { setBusy(false); }
  };

  const withdraw = async (o: Offer) => {
    if (!(await confirmDialog({ title: 'Tarik pengajuan', message: `Pengajuan "${o.nama}" akan ditarik.`, confirmText: 'Tarik', danger: true }))) return;
    try { await offersApi.remove(o.id); notify('Pengajuan ditarik.'); void reload(); } catch (e) { notify((e as Error).message || 'Gagal menarik pengajuan.', 'error'); }
  };

  return (
    <div className="orders-page">
      <div className="page-title">Jual Akun</div>
      <div className="page-subtitle">Punya akun Blox Fruits yang ingin dijual? Ajukan di sini. Admin menilai, menetapkan harga jual, lalu menghubungi Anda lewat WhatsApp.</div>

      <div className="notice-box">
        <strong>Jangan kirim kata sandi atau email akun Anda melalui formulir ini.</strong> Serah terima akun baru dibahas langsung dengan admin lewat WhatsApp setelah pengajuan disetujui.
      </div>

      {!user ? (
        <div className="empty-state"><p>Silakan masuk terlebih dahulu untuk mengajukan akun.</p>
          <button className="btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('auth')}>Masuk / Daftar</button></div>
      ) : (
        <>
          <div className="checkout-form sell-form">
            <div className="acc-form-title">Data akun</div>
            {field('nama', 'Judul akun', 'Masukkan judul akun')}
            <div className="sell-row">
              {field('level', 'Level', 'Masukkan level', 'number')}
              {field('harga', 'Harga yang diinginkan (Rp)', 'Masukkan harga yang diinginkan', 'number')}
            </div>
            {field('contact', 'Nomor WhatsApp Anda', 'Masukkan nomor WhatsApp', 'tel')}
            {field('permanent', 'Buah permanent', 'Masukkan buah permanent')}
            {field('fruitInv', 'Fruit inventory', 'Masukkan fruit inventory')}
            {field('gamepass', 'Gamepass', 'Masukkan gamepass')}
            {field('item', 'Item / aksesoris', 'Masukkan item atau aksesoris')}
            {field('title', 'Title / gelar', 'Masukkan title atau gelar')}
            <div className="form-group"><label className="form-label">Keterangan tambahan</label>
              <textarea className="form-input" rows={4} maxLength={4000} value={f.keterangan} onChange={e => setF({ ...f, keterangan: e.target.value })} placeholder="Masukkan keterangan tambahan" /></div>
            <div className="form-group"><label className="form-label">Foto akun (1 sampai {MAX_PHOTOS})</label>
              <div className="thumb-row">
                {photos.map(u => (
                  <div className="thumb" key={u}><img src={u} alt="Foto akun" /><button type="button" aria-label="Hapus foto" onClick={() => setPhotos(p => p.filter(x => x !== u))}>×</button></div>
                ))}
                {photos.length < MAX_PHOTOS && (
                  <label className={`upload-box thumb-add${uploading ? ' is-busy' : ''}`}>
                    <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple disabled={uploading} onChange={e => { void addPhotos(e.target.files); e.target.value = ''; }} />
                    {uploading ? 'Mengunggah...' : '+ Foto'}
                  </label>
                )}
              </div>
              <div className="auth-hint" style={{ margin: '0.5rem 0 0' }}>Tampilkan level, inventory buah, dan gamepass dengan jelas.</div></div>
            <button className="btn-primary" style={{ width: '100%', padding: '1rem' }} disabled={busy || uploading} onClick={submit}>{busy ? 'Mengirim...' : 'Kirim Pengajuan'}</button>
          </div>

          <div className="admin-h2">Pengajuan saya</div>
          {error ? <div className="empty-state"><p>Gagal memuat pengajuan: {error}</p></div>
            : !loaded ? <SkeletonCards kind="order" count={2} />
            : data.length === 0 ? <div className="empty-state" style={{ padding: '2rem' }}><p>Belum ada pengajuan.</p></div>
            : byNewest(data).map(o => (
              <div className="offer-card" key={o.id}>
                {csv(o.foto)[0] && <img className="offer-thumb" src={csv(o.foto)[0]} alt="" loading="lazy" />}
                <div className="offer-body">
                  <div className="order-name">{o.nama}</div>
                  <div className="order-date">Level {o.level} · diminta {fmt(o.harga)}</div>
                  {o.status === 'approved' && <div className="offer-note ok">Disetujui dan sudah tayang di halaman Akun. Admin akan menghubungi Anda.</div>}
                  {o.adminNote && <div className="offer-note">Catatan admin: {o.adminNote}</div>}
                </div>
                <div className="order-meta" style={{ flexDirection: 'column', alignItems: 'flex-end', gap: '0.4rem' }}>
                  <span className={`status-badge ${OFFER_BADGE[o.status]}`}>{OFFER_LABEL[o.status]}</span>
                  {o.status === 'pending' && <button className="action-btn action-cancel" onClick={() => withdraw(o)}>Tarik</button>}
                </div>
              </div>
            ))}
        </>
      )}
    </div>
  );
}
