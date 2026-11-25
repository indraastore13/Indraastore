import { useState } from 'react';
import { uploadImage } from '@/core/api/upload';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { byNewest, csv, fmt } from '@/core/lib/format';
import { accountsApi } from '@/modules/accounts/api';
import type { Account, AccountInput, AccStatus } from '@/modules/accounts/types';
import { effectiveAccStatus } from '@/modules/accounts/utils';
import { Empty } from './shared';
import { confirmDialog } from '@/shared/components/ConfirmDialog';

const blankAcc: AccountInput = { nama: '', level: 0, harga: 0, status: 'tersedia', gamepass: '', permanent: '', fruitInv: '', item: '', title: '', keterangan: '', foto: '' };

export default function AccountsPanel() {
  const { notify } = useApp();
  const { data, reload } = usePoll(accountsApi.list, [] as Account[], []);
  const [f, setF] = useState<AccountInput>(blankAcc);
  const [editing, setEditing] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const text = (k: keyof AccountInput, label: string, ph = '') => (
    <div className="form-group"><label className="form-label">{label}</label>
      <input className="form-input" value={String(f[k])} placeholder={ph} onChange={e => setF({ ...f, [k]: e.target.value })} /></div>
  );
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      const urls: string[] = [];
      for (let i = 0; i < files.length; i++) { setStatus(`Mengunggah foto ${i + 1} dari ${files.length}...`); urls.push(await uploadImage(files[i])); }
      setF(p => ({ ...p, foto: [...csv(p.foto), ...urls].join(', ') }));
      setStatus(`${urls.length} foto berhasil diunggah.`); notify(`${urls.length} foto akun berhasil diunggah.`);
    } catch (e) { setStatus(''); notify('Gagal mengunggah foto: ' + (e as Error).message, 'error'); }
  };
  const save = async () => {
    if (!f.nama.trim()) { notify('Nama akun wajib diisi.', 'error'); return; }
    if (f.harga <= 0) { notify('Harga harus lebih dari 0.', 'error'); return; }
    try {
      if (editing) { await accountsApi.update(editing, f); notify('Akun berhasil diperbarui.'); } else { await accountsApi.create(f); notify('Akun berhasil ditambahkan.'); }
      setF(blankAcc); setEditing(null); setStatus(''); void reload();
    } catch { notify('Gagal menyimpan akun. Periksa izin admin atau koneksi.', 'error'); }
  };
  const del = async (a: Account) => {
    if (!(await confirmDialog({ title: 'Hapus akun', message: 'Akun ini akan dihapus.', confirmText: 'Hapus', danger: true }))) return;
    try { await accountsApi.remove(a.id); notify('Akun berhasil dihapus.'); void reload(); } catch { notify('Gagal menghapus akun.', 'error'); }
  };
  const toggle = async (a: Account) => {
    const next: AccStatus = effectiveAccStatus(a) === 'terjual' ? 'tersedia' : 'terjual';
    try { await accountsApi.update(a.id, { status: next, ...(next === 'tersedia' ? {} : {}) }); notify(`Status diubah ke "${next}"`); void reload(); } catch { notify('Gagal mengubah status akun.', 'error'); }
  };
  const edit = (a: Account) => { const { id: _i, createdAtMs: _c, reservedBy: _b, reservedAt: _r, ...rest } = a; setF(rest); setEditing(a.id); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  return (
    <>
      <div className="admin-section-title">Akun dijual</div>
      <div className="admin-section-sub">Tambah dan ubah akun yang dijual</div>
      <div className="checkout-form">
        <div className="acc-form-title">{editing ? 'Edit akun: ' + f.nama : 'Tambah akun'}</div>
        {text('nama', 'Nama / Judul Akun', 'Contoh: Akun Dragon Level 2450')}
        <div className="form-group"><label className="form-label">Level</label><input className="form-input" type="number" min={1} value={f.level || ''} onChange={e => setF({ ...f, level: parseInt(e.target.value, 10) || 0 })} /></div>
        <div className="form-group"><label className="form-label">Harga (Rp)</label><input className="form-input" type="number" min={0} step={1000} value={f.harga || ''} onChange={e => setF({ ...f, harga: parseInt(e.target.value, 10) || 0 })} /></div>
        <div className="form-group"><label className="form-label">Status Akun</label>
          <select className="form-input" value={f.status} onChange={e => setF({ ...f, status: e.target.value as AccStatus })}><option value="tersedia">Tersedia</option><option value="terjual">Terjual</option><option value="reserved">Reserved</option></select></div>
        {text('gamepass', 'Gamepass', 'Fruit Notifier, 2x EXP, Portals...')}
        {text('permanent', 'Buah Permanent', 'Dragon, Dough, Leopard...')}
        {text('fruitInv', 'Fruit Inventory', 'Control, Venom, Shadow...')}
        {text('item', 'Item / Aksesoris', 'Leviathan Crown, Dark Dagger...')}
        {text('title', 'Title / Gelar', 'Sea Legend, Dragon Slayer...')}
        <div className="form-group"><label className="form-label">Keterangan Lengkap</label>
          <textarea className="form-input" rows={4} value={f.keterangan} onChange={e => setF({ ...f, keterangan: e.target.value })} placeholder="Race, fighting style, mastery, dll." /></div>
        <div className="form-group"><label className="form-label">Foto (boleh lebih dari satu)</label>
          <input type="file" accept="image/*" multiple onChange={e => { void upload(e.target.files); e.target.value = ''; }} />
          {status && <div style={{ fontSize: '0.8rem', marginTop: '0.4rem' }}>{status}</div>}
          {csv(f.foto).length > 0 && (
            <div className="thumb-row" style={{ marginTop: '0.75rem' }}>
              {csv(f.foto).map(u => (
                <div className="thumb" key={u}>
                  <img src={u} alt="foto akun" />
                  <button type="button" aria-label="Hapus foto" onClick={() => setF(p => ({ ...p, foto: csv(p.foto).filter(x => x !== u).join(', ') }))}>×</button>
                </div>
              ))}
            </div>
          )}</div>
        <button className="btn-primary" onClick={save}>Simpan Akun</button>
        {editing && <button className="btn-secondary" onClick={() => { setF(blankAcc); setEditing(null); }}>Batal Edit</button>}
      </div>
      <div className="admin-h2">Daftar akun</div>
      <div className="table-wrapper"><table className="admin-table">
        {data.length === 0 ? <Empty cols={6} text="Belum ada akun" /> : <><thead><tr><th>Nama</th><th>Level</th><th>Harga</th><th>Buah Permanent</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>{byNewest(data).map(a => (
            <tr key={a.id}><td>{a.nama}</td><td>{a.level || '—'}</td><td>{fmt(a.harga)}</td><td>{csv(a.permanent).slice(0, 3).join(', ') || '—'}</td>
              <td><span className="status-badge status-process">{effectiveAccStatus(a)}</span></td>
              <td><button className="action-btn action-process" onClick={() => edit(a)}>Edit</button><button className="action-btn action-done" onClick={() => toggle(a)}>Ubah Status</button><button className="action-btn action-del" onClick={() => del(a)}>Hapus</button></td></tr>))}</tbody></>}
      </table></div>
    </>
  );
}
