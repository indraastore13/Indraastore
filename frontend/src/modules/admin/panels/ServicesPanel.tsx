import { useMemo, useState } from 'react';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { fmt } from '@/core/lib/format';
import { servicesApi } from '@/modules/services/api';
import type { ServiceInput } from '@/modules/services/api';
import { SUB_CATS, subLabel } from '@/modules/services/data/categories';
import type { Service } from '@/modules/services/types';
import { Empty } from './shared';
import { confirmDialog } from '@/shared/components/ConfirmDialog';

type Kind = 'joki' | 'fruit';
// Isi form disimpan sebagai teks supaya kolom bisa dikosongkan. subKey '__new' = kategori baru yang diketik (newSub).
interface Form { name: string; price: string; kind: Kind; subKey: string; newSub: string; tag: string; badge: string; active: boolean; }
const NEW_SUB = '__new';
const blank: Form = { name: '', price: '', kind: 'joki', subKey: 'joki', newSub: '', tag: '', badge: '', active: true };
const kindOf = (s: Service): Kind => (s.category === 'fruit' ? 'fruit' : 'joki');

export default function ServicesPanel() {
  const { notify, reloadSettings } = useApp();
  const { data, error, reload } = usePoll(servicesApi.listAll, [] as Service[], [], 30000);
  const [f, setF] = useState<Form>(blank);
  const [editing, setEditing] = useState<Service | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const [fSub, setFSub] = useState('all');
  const [fStatus, setFStatus] = useState<'all' | 'on' | 'off'>('all');
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(p => ({ ...p, [k]: v }));

  // Kategori yang bisa dipilih untuk satu jenis: bawaan + yang sudah dipakai layanan (termasuk buatan admin sebelumnya).
  const subsFor = (kind: Kind) => {
    const base = SUB_CATS[kind].filter(c => c.key !== 'all');
    const known = new Set(base.map(c => c.key));
    const used = [...new Set(data.filter(s => kindOf(s) === kind).map(s => s.sub))].filter(k => !known.has(k)).sort();
    return [...base, ...used.map(k => ({ key: k, label: subLabel(k) }))];
  };
  const allSubs = useMemo(() => {
    const m = new Map<string, string>();
    data.forEach(s => m.set(s.sub, subLabel(s.sub)));
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [data]);

  const refresh = async () => { await Promise.all([reload(), reloadSettings()]); };
  const reset = () => { setF(blank); setEditing(null); };
  const edit = (s: Service) => {
    setEditing(s);
    setF({ name: s.name, price: String(s.price), kind: kindOf(s), subKey: s.sub, newSub: '', tag: s.tag || '', badge: s.badge || '', active: s.active !== false });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const save = async () => {
    const name = f.name.trim();
    const price = Number(f.price);
    if (!name) { notify('Nama layanan wajib diisi.', 'error'); return; }
    if (f.price.trim() === '' || Number.isNaN(price) || price < 0) { notify('Harga tidak valid.', 'error'); return; }
    const sub = (f.subKey === NEW_SUB ? f.newSub : f.subKey).trim().toLowerCase().replace(/\s+/g, ' ');
    if (!sub) { notify('Pilih kategori atau isi nama kategori baru.', 'error'); return; }
    if (!/^[a-z0-9][a-z0-9 ]{0,29}$/.test(sub)) { notify('Nama kategori hanya boleh huruf, angka, dan spasi (maks. 30 karakter).', 'error'); return; }
    const body: ServiceInput = {
      name, price: Math.round(price), category: f.kind === 'fruit' ? 'fruit' : sub, sub,
      tag: f.tag.trim(), badge: f.kind === 'fruit' ? (editing?.badge ?? '') : f.badge.trim(), active: f.active,
    };
    setBusy(true);
    try {
      if (editing) { await servicesApi.update(editing.id, body); notify('Layanan diperbarui.'); }
      else { await servicesApi.create(body); notify('Layanan ditambahkan.'); }
      reset(); await refresh();
    } catch (e) { notify((e as Error).message || 'Gagal menyimpan layanan.', 'error'); }
    finally { setBusy(false); }
  };
  const toggle = async (s: Service) => {
    const on = s.active !== false;
    try { await servicesApi.update(s.id, { active: !on }); notify(on ? 'Layanan disembunyikan dari pembeli.' : 'Layanan ditampilkan lagi.'); await refresh(); }
    catch (e) { notify((e as Error).message || 'Gagal mengubah status layanan.', 'error'); }
  };
  const del = async (s: Service) => {
    if (!(await confirmDialog({ title: 'Hapus layanan', message: `${s.name} akan dihapus dari daftar. Pesanan lama tetap menyimpan nama dan harganya. Untuk menghentikan sementara, gunakan Sembunyikan.`, confirmText: 'Hapus', danger: true }))) return;
    try { await servicesApi.remove(s.id); notify('Layanan dihapus.'); if (editing?.id === s.id) reset(); await refresh(); }
    catch { notify('Gagal menghapus layanan.', 'error'); }
  };

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return data.filter(s =>
      (fSub === 'all' || s.sub === fSub) &&
      (fStatus === 'all' || (fStatus === 'on') === (s.active !== false)) &&
      (!t || [s.name, s.tag, s.badge].some(x => (x || '').toLowerCase().includes(t))));
  }, [data, q, fSub, fStatus]);
  const hidden = data.filter(s => s.active === false).length;

  return (
    <>
      <div className="admin-section-title">Layanan</div>
      <div className="admin-section-sub">Tambah, ubah, sembunyikan, atau hapus layanan yang dijual. Perubahan langsung terlihat oleh pembeli (maks. 30 detik) tanpa deploy. Stok buah, Fruit Magnet, dan Fruit Skin diatur di menu Toko.</div>

      <div className="checkout-form">
        <div className="acc-form-title">{editing ? `Edit layanan: ${editing.name}` : 'Tambah layanan'}</div>
        <div className="form-group"><label className="form-label">Nama layanan</label>
          <input className="form-input" maxLength={120} value={f.name} onChange={e => set('name', e.target.value)} placeholder={f.kind === 'fruit' ? 'Nama buah atau item' : 'Contoh: 150 Mastery Melee/Sword'} /></div>
        <div className="form-group"><label className="form-label">Harga (Rp)</label>
          <input className="form-input" type="number" min={0} value={f.price} onChange={e => set('price', e.target.value)} /></div>
        <div className="form-group"><label className="form-label">Jenis</label>
          <select className="form-input" value={f.kind} onChange={e => { const k = e.target.value as Kind; setF(p => ({ ...p, kind: k, subKey: subsFor(k)[0]?.key ?? NEW_SUB, newSub: '' })); }}>
            <option value="joki">Joki / layanan lain</option><option value="fruit">Buah, Fruit Magnet, dan Fruit Skin</option></select></div>
        <div className="form-group"><label className="form-label">Kategori</label>
          <select className="form-input" value={f.subKey} onChange={e => set('subKey', e.target.value)}>
            {subsFor(f.kind).map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
            <option value={NEW_SUB}>+ Kategori baru…</option></select>
          {f.subKey === NEW_SUB && <input className="form-input" style={{ marginTop: '0.5rem' }} maxLength={30} value={f.newSub} onChange={e => set('newSub', e.target.value)} placeholder="Nama kategori baru, mis. Game Pass" />}</div>
        <div className="form-group"><label className="form-label">Judul kecil (opsional)</label>
          <input className="form-input" maxLength={80} value={f.tag} onChange={e => set('tag', e.target.value)} placeholder="Teks pendek di atas, mis. Boss Raid" /></div>
        {f.kind === 'joki' && <div className="form-group"><label className="form-label">Keterangan / syarat (opsional)</label>
          <input className="form-input" maxLength={200} value={f.badge} onChange={e => set('badge', e.target.value)} placeholder="Tampil di kartu layanan, mis. Wajib Level 2200 keatas" /></div>}
        <label className="promo-check"><input type="checkbox" checked={f.active} onChange={e => set('active', e.target.checked)} /> Tampilkan ke pembeli</label>
        <div className="offer-btns" style={{ marginTop: '1rem' }}>
          <button className="btn-primary" disabled={busy} onClick={save}>{busy ? 'Menyimpan...' : editing ? 'Simpan perubahan' : 'Tambah layanan'}</button>
          {editing && <button className="btn-secondary" disabled={busy} onClick={reset}>Batal</button>}
        </div>
      </div>

      <div className="admin-h2" style={{ marginTop: '1.5rem' }}>Daftar layanan ({data.length}{hidden > 0 ? `, ${hidden} disembunyikan` : ''})</div>
      <div className="offer-btns" style={{ margin: '0.5rem 0 0.75rem', flexWrap: 'wrap' }}>
        <input className="form-input" style={{ maxWidth: 220 }} placeholder="Cari nama layanan" value={q} onChange={e => setQ(e.target.value)} />
        <select className="form-input" style={{ maxWidth: 200 }} value={fSub} onChange={e => setFSub(e.target.value)}>
          <option value="all">Semua kategori</option>{allSubs.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <select className="form-input" style={{ maxWidth: 170 }} value={fStatus} onChange={e => setFStatus(e.target.value as 'all' | 'on' | 'off')}>
          <option value="all">Semua status</option><option value="on">Tampil</option><option value="off">Disembunyikan</option></select>
      </div>
      <div className="table-wrapper"><table className="admin-table">
        {error && data.length === 0 ? <Empty cols={5} text="Gagal memuat layanan. Pastikan migrasi backend sudah dijalankan." />
          : list.length === 0 ? <Empty cols={5} text={data.length === 0 ? 'Belum ada layanan' : 'Tidak ada layanan yang cocok'} />
          : <><thead><tr><th>Layanan</th><th>Kategori</th><th>Harga</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>{list.map(s => {
              const on = s.active !== false;
              return (
                <tr key={s.id} style={on ? undefined : { opacity: 0.6 }}>
                  <td><strong>{s.name}</strong>{(s.tag || s.badge) && <div className="order-date">{[s.tag, kindOf(s) === 'joki' ? s.badge : ''].filter(Boolean).join(' · ')}</div>}</td>
                  <td>{kindOf(s) === 'fruit' ? 'Buah · ' : ''}{subLabel(s.sub)}</td>
                  <td>{fmt(s.price)}</td>
                  <td><span className={`status-badge ${on ? 'status-done' : 'status-cancel'}`}>{on ? 'Tampil' : 'Disembunyikan'}</span></td>
                  <td>
                    <button className="action-btn action-process" onClick={() => edit(s)}>Edit</button>
                    <button className="action-btn action-cancel" onClick={() => toggle(s)}>{on ? 'Sembunyikan' : 'Tampilkan'}</button>
                    <button className="action-btn action-del" onClick={() => del(s)}>Hapus</button>
                  </td>
                </tr>);
            })}</tbody></>}
      </table></div>
    </>
  );
}
