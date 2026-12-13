import { useState } from 'react';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { byNewest, fmt } from '@/core/lib/format';
import { promoApi } from '@/modules/promo/api';
import type { Promo, PromoInput, PromoType } from '@/modules/promo/types';
import { Empty } from './shared';
import { confirmDialog } from '@/shared/components/ConfirmDialog';

// Isi form disimpan sebagai teks supaya kolom bisa dikosongkan; 0 / kosong = tanpa batas.
interface Form { code: string; type: PromoType; value: string; maxDiscount: string; minTotal: string; quota: string; perUser: string; startsAt: string; expiresAt: string; active: boolean; featured: boolean; note: string; }
const blank: Form = { code: '', type: 'percent', value: '', maxDiscount: '', minTotal: '', quota: '', perUser: '1', startsAt: '', expiresAt: '', active: true, featured: false, note: '' };

// <input type="datetime-local"> memakai jam setempat; server menyimpan milidetik.
const toLocal = (ms: number) => (ms ? new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
const fromLocal = (s: string) => (s ? new Date(s).getTime() : 0);
const num = (s: string) => (s.trim() === '' ? 0 : Number(s));
const fmtDate = (ms: number) => new Date(ms).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const discountText = (p: Promo) => (p.type === 'percent' ? `${p.value}%${p.maxDiscount > 0 ? ` (maks ${fmt(p.maxDiscount)})` : ''}` : fmt(p.value));
const periodText = (p: Promo) => (!p.startsAt && !p.expiresAt ? 'Tanpa batas waktu' : `${p.startsAt ? fmtDate(p.startsAt) : 'Sekarang'} – ${p.expiresAt ? fmtDate(p.expiresAt) : 'Tanpa akhir'}`);
const statusOf = (p: Promo, now: number): [string, string] => {
  if (!p.active) return ['Nonaktif', 'status-cancel'];
  if (p.startsAt && now < p.startsAt) return ['Belum mulai', 'status-pending'];
  if (p.expiresAt && now > p.expiresAt) return ['Berakhir', 'status-cancel'];
  if (p.quota > 0 && p.uses >= p.quota) return ['Kuota habis', 'status-cancel'];
  return ['Aktif', 'status-done'];
};

export default function PromoPanel() {
  const { notify } = useApp();
  const { data, error, reload } = usePoll(promoApi.list, [] as Promo[], [], 20000);
  const [f, setF] = useState<Form>(blank);
  const [editing, setEditing] = useState<Promo | null>(null);
  const [busy, setBusy] = useState(false);
  const now = Date.now();
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(p => ({ ...p, [k]: v }));

  const field = (k: 'value' | 'maxDiscount' | 'minTotal' | 'quota' | 'perUser', label: string, hint: string, step = 1) => (
    <div className="form-group"><label className="form-label">{label}</label>
      <input className="form-input" type="number" min={0} step={step} value={f[k]} onChange={e => set(k, e.target.value)} />
      <div className="auth-hint" style={{ margin: '0.35rem 0 0' }}>{hint}</div></div>
  );

  const reset = () => { setF(blank); setEditing(null); };
  const edit = (p: Promo) => {
    setEditing(p);
    setF({ code: p.code, type: p.type, value: String(p.value), maxDiscount: p.maxDiscount ? String(p.maxDiscount) : '', minTotal: p.minTotal ? String(p.minTotal) : '', quota: p.quota ? String(p.quota) : '', perUser: String(p.perUser), startsAt: toLocal(p.startsAt), expiresAt: toLocal(p.expiresAt), active: p.active, featured: p.featured, note: p.note });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const save = async () => {
    const value = num(f.value);
    if (!editing && !/^[A-Za-z0-9_-]{3,24}$/.test(f.code.trim())) { notify('Kode harus 3-24 karakter: huruf, angka, - atau _.', 'error'); return; }
    if (f.type === 'percent' && !(value >= 1 && value <= 100)) { notify('Potongan persen harus antara 1 dan 100.', 'error'); return; }
    if (f.type === 'fixed' && value < 1000) { notify('Potongan nominal minimal Rp 1.000.', 'error'); return; }
    const startsAt = fromLocal(f.startsAt), expiresAt = fromLocal(f.expiresAt);
    if (startsAt && expiresAt && expiresAt <= startsAt) { notify('Tanggal berakhir harus setelah tanggal mulai.', 'error'); return; }
    const body: PromoInput = {
      code: f.code.trim().toUpperCase(), type: f.type, value,
      maxDiscount: f.type === 'percent' ? num(f.maxDiscount) : 0, minTotal: num(f.minTotal), quota: num(f.quota), perUser: num(f.perUser),
      startsAt, expiresAt, active: f.active, featured: f.featured, note: f.note.trim(),
    };
    setBusy(true);
    try {
      if (editing) { const { code: _c, ...rest } = body; await promoApi.update(editing.id, rest); notify('Kode promo diperbarui.'); }
      else { await promoApi.create(body); notify('Kode promo dibuat.'); }
      reset(); void reload();
    } catch (e) { notify((e as Error).message || 'Gagal menyimpan kode promo.', 'error'); }
    finally { setBusy(false); }
  };
  const toggle = async (p: Promo) => {
    const { id: _i, code: _c, uses: _u, saved: _s, createdAtMs: _m, ...rest } = p;
    try { await promoApi.update(p.id, { ...rest, active: !p.active }); notify(p.active ? 'Kode dinonaktifkan.' : 'Kode diaktifkan.'); void reload(); } catch (e) { notify((e as Error).message || 'Gagal mengubah status kode.', 'error'); }
  };
  const del = async (p: Promo) => {
    if (!(await confirmDialog({ title: 'Hapus kode promo', message: `Kode ${p.code} akan dihapus. Pesanan sebelumnya tetap menyimpan potongan harga. Untuk menghentikan sementara, gunakan Nonaktifkan.`, confirmText: 'Hapus', danger: true }))) return;
    try { await promoApi.remove(p.id); notify('Kode promo dihapus.'); if (editing?.id === p.id) reset(); void reload(); } catch { notify('Gagal menghapus kode promo.', 'error'); }
  };

  const list = byNewest(data);
  return (
    <>
      <div className="admin-section-title">Kode Promo</div>
      <div className="admin-section-sub">Buat dan atur kode diskon untuk pesanan layanan. Satu kali pemesanan dihitung satu pemakaian; pesanan yang dibatalkan mengembalikan kuota.</div>
      <div className="checkout-form">
        <div className="acc-form-title">{editing ? `Edit kode: ${editing.code}` : 'Buat kode promo'}</div>
        <div className="form-group"><label className="form-label">Kode</label>
          <input className="form-input" value={f.code} maxLength={24} disabled={!!editing} placeholder="Contoh: HEMAT10" onChange={e => set('code', e.target.value.toUpperCase().replace(/\s+/g, ''))} />
          <div className="auth-hint" style={{ margin: '0.35rem 0 0' }}>{editing ? 'Kode tidak dapat diubah. Buat kode baru bila perlu.' : 'Huruf besar, angka, - atau _ (3-24 karakter).'}</div></div>
        <div className="form-group"><label className="form-label">Jenis potongan</label>
          <select className="form-input" value={f.type} onChange={e => set('type', e.target.value as PromoType)}><option value="percent">Persen (%)</option><option value="fixed">Nominal (Rp)</option></select></div>
        {field('value', f.type === 'percent' ? 'Besar potongan (%)' : 'Besar potongan (Rp)', f.type === 'percent' ? '1 sampai 100.' : 'Minimal Rp 1.000. Tidak pernah melebihi total belanja.', f.type === 'percent' ? 1 : 1000)}
        {f.type === 'percent' && field('maxDiscount', 'Potongan maksimal (Rp)', 'Kosong atau 0 = tanpa batas.', 1000)}
        {field('minTotal', 'Minimal belanja (Rp)', 'Total keranjang sebelum diskon. Kosong atau 0 = tanpa syarat.', 1000)}
        {field('quota', 'Kuota total pemakaian', 'Kosong atau 0 = tidak dibatasi.')}
        {field('perUser', 'Batas per pengguna', '1 = sekali pakai per akun. 0 = tidak dibatasi.')}
        <div className="form-group"><label className="form-label">Mulai berlaku (opsional)</label>
          <input className="form-input" type="datetime-local" value={f.startsAt} onChange={e => set('startsAt', e.target.value)} /></div>
        <div className="form-group"><label className="form-label">Berakhir (opsional)</label>
          <input className="form-input" type="datetime-local" value={f.expiresAt} onChange={e => set('expiresAt', e.target.value)} /></div>
        <div className="form-group"><label className="form-label">Catatan internal (opsional)</label>
          <input className="form-input" maxLength={200} value={f.note} onChange={e => set('note', e.target.value)} placeholder="Hanya terlihat oleh admin" /></div>
        <label className="promo-check"><input type="checkbox" checked={f.active} onChange={e => set('active', e.target.checked)} /> Aktif</label>
        <label className="promo-check"><input type="checkbox" checked={f.featured} onChange={e => set('featured', e.target.checked)} /> Tampilkan di beranda (banner)</label>
        <div className="offer-btns" style={{ marginTop: '1rem' }}>
          <button className="btn-primary" disabled={busy} onClick={save}>{busy ? 'Menyimpan...' : editing ? 'Simpan perubahan' : 'Buat kode'}</button>
          {editing && <button className="btn-secondary" disabled={busy} onClick={reset}>Batal</button>}
        </div>
      </div>

      <div className="table-wrapper" style={{ marginTop: '1.5rem' }}><table className="admin-table">
        {error && list.length === 0 ? <Empty cols={6} text="Gagal memuat kode promo. Pastikan migrasi backend sudah dijalankan." />
          : list.length === 0 ? <Empty cols={6} text="Belum ada kode promo" />
          : <><thead><tr><th>Kode</th><th>Potongan</th><th>Syarat</th><th>Pemakaian</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>{list.map(p => {
              const [label, cls] = statusOf(p, now);
              return (
                <tr key={p.id}>
                  <td><strong>{p.code}</strong>{p.note && <div className="order-date">{p.note}</div>}</td>
                  <td>{discountText(p)}</td>
                  <td>{[p.minTotal > 0 ? `Min. ${fmt(p.minTotal)}` : '', p.perUser > 0 ? `${p.perUser}x per akun` : 'Tanpa batas per akun', periodText(p)].filter(Boolean).join(' · ')}</td>
                  <td>{p.uses}{p.quota > 0 ? ` / ${p.quota}` : ''}x{p.saved > 0 && <div className="order-date">Total potongan {fmt(p.saved)}</div>}</td>
                  <td><span className={`status-badge ${cls}`}>{label}</span></td>
                  <td>
                    <button className="action-btn action-process" onClick={() => edit(p)}>Edit</button>
                    <button className="action-btn action-cancel" onClick={() => toggle(p)}>{p.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
                    <button className="action-btn action-del" onClick={() => del(p)}>Hapus</button>
                  </td>
                </tr>);
            })}</tbody></>}
      </table></div>
    </>
  );
}
