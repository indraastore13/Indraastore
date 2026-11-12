import { useState } from 'react';
import { useApp } from '@/core/context';
import { settingsApi } from '@/modules/store/api';

export default function StorePanel() {
  const { settings, services, notify, reloadSettings } = useApp();
  const [price, setPrice] = useState<Record<number, string>>({});
  const [stock, setStock] = useState<Record<number, string>>({});
  const val = (m: Record<number, string>, id: number, d: number) => m[id] ?? String(d);
  const save = async (id: number, fruit: boolean) => {
    const p = Number(val(price, id, services.find(s => s.id === id)?.price ?? 0));
    if (Number.isNaN(p) || p < 0) { notify('Harga tidak valid.', 'error'); return; }
    const patch: { prices: Record<string, number>; fruitStock?: Record<string, number> } = { prices: { [id]: p } };
    if (fruit) {
      const st = Number(val(stock, id, settings.fruitStock[id] ?? 0));
      if (Number.isNaN(st) || st < 0) { notify('Stok tidak valid.', 'error'); return; }
      patch.fruitStock = { [id]: st };
    }
    try { await settingsApi.update(patch); await reloadSettings(); notify('Perubahan disimpan.'); } catch { notify('Gagal menyimpan. Periksa izin admin atau koneksi.', 'error'); }
  };
  const toggle = async () => {
    try { await settingsApi.update({ storeOpen: !settings.storeOpen }); await reloadSettings(); notify(settings.storeOpen ? 'Toko berhasil ditutup.' : 'Toko berhasil dibuka.'); } catch { notify('Gagal mengubah status toko.', 'error'); }
  };
  const num = (m: Record<number, string>, set: (v: Record<number, string>) => void, id: number, d: number, w: number) =>
    <input type="number" className="form-input" min={0} style={{ width: w, padding: '0.35rem 0.5rem', fontSize: '0.85rem' }} value={val(m, id, d)} onChange={e => set({ ...m, [id]: e.target.value })} />;
  return (
    <>
      <div className="admin-section-title">Pengaturan Toko</div>
      <div className="admin-section-sub">Buka/tutup toko dan kelola layanan</div>
      <div className="store-control">
        <div className="store-status-big">
          <div className={`store-dot ${settings.storeOpen ? 'open' : ''}`} />
          <div><div className="store-status-label">Toko Sedang {settings.storeOpen ? 'BUKA' : 'TUTUP'}</div>
            <div className="store-status-sub">{settings.storeOpen ? 'Pelanggan dapat melakukan pemesanan saat ini' : 'Pemesanan dinonaktifkan sementara'}</div></div>
        </div>
        <button className={`toggle-btn ${settings.storeOpen ? 'toggle-close' : 'toggle-open'}`} onClick={toggle}>{settings.storeOpen ? 'Tutup Toko' : 'Buka Toko'}</button>
      </div>
      <div className="admin-section-title" style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Kelola Harga Layanan Joki</div>
      <div className="table-wrapper"><table className="admin-table">
        <thead><tr><th>Layanan</th><th>Kategori</th><th>Harga (Rp)</th><th>Simpan</th></tr></thead>
        <tbody>{services.filter(s => s.category !== 'fruit').map(s => (
          <tr key={s.id}><td>{s.name}</td><td>{s.category}</td><td>{num(price, setPrice, s.id, s.price, 110)}</td><td><button className="action-btn action-process" onClick={() => save(s.id, false)}>Simpan</button></td></tr>))}</tbody>
      </table></div>
      <div className="admin-section-title" style={{ fontSize: '1.2rem', margin: '2rem 0 1rem' }}>Kelola Stok &amp; Harga Buah (Fruit)</div>
      <div className="admin-section-sub">Atur stok (0 = Habis) dan harga jual buah secara manual</div>
      <div className="table-wrapper"><table className="admin-table">
        <thead><tr><th>Buah</th><th>Stok</th><th>Harga (Rp)</th><th>Status</th><th>Simpan</th></tr></thead>
        <tbody>{services.filter(s => s.category === 'fruit').map(s => (
          <tr key={s.id}><td>{s.name}</td><td>{num(stock, setStock, s.id, settings.fruitStock[s.id] ?? 0, 80)}</td><td>{num(price, setPrice, s.id, s.price, 110)}</td>
            <td><span className={`status-badge ${s.badge === 'Stok Habis' ? 'status-cancel' : 'status-done'}`}>{s.badge === 'Stok Habis' ? 'Habis' : 'Ready'}</span></td>
            <td><button className="action-btn action-process" onClick={() => save(s.id, true)}>Simpan</button></td></tr>))}</tbody>
      </table></div>
    </>
  );
}
