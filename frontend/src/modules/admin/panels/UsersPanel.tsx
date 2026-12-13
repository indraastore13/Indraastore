import { useMemo, useState } from 'react';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { fmt } from '@/core/lib/format';
import type { User } from '@/modules/auth/types';
import type { Order } from '@/modules/orders/types';
import { usersApi } from '@/modules/users/api';
import { Empty } from './shared';
import { confirmDialog } from '@/shared/components/ConfirmDialog';
import Modal from '@/shared/components/Modal';

export default function UsersPanel({ orders }: { orders: Order[] }) {
  const { notify } = useApp();
  const { data, error, reload } = usePoll(usersApi.list, [] as User[], [], 60000);
  const [q, setQ] = useState('');
  const [blockFor, setBlockFor] = useState<User | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  // jumlah pesanan dan total belanja (pesanan selesai) per pengguna
  const byUid = useMemo(() => {
    const m: Record<string, { count: number; spent: number }> = {};
    orders.forEach(o => {
      const e = (m[o.uid] ||= { count: 0, spent: 0 });
      e.count++; if (o.status === 'done') e.spent += o.price || 0;
    });
    return m;
  }, [orders]);

  const needle = q.trim().toLowerCase();
  const list = data.filter(u => !needle || [u.username, u.email, u.ingame].some(t => (t || '').toLowerCase().includes(needle)));
  const blockedCount = data.filter(u => u.blocked).length;

  const del = async (u: User) => {
    if (!(await confirmDialog({ title: 'Hapus pengguna', message: `Profil pengguna \"${u.username}\" akan dihapus. Pesanan terkait tetap tersimpan.`, confirmText: 'Hapus', danger: true }))) return;
    try { await usersApi.remove(u.uid); notify(`Profil pengguna \"${u.username}\" berhasil dihapus.`); void reload(); } catch { notify('Gagal menghapus pengguna.', 'error'); }
  };

  const openBlock = (u: User) => { setNote(''); setBlockFor(u); };
  const doBlock = async () => {
    if (!blockFor) return;
    setBusy(true);
    try { await usersApi.block(blockFor.uid, true, note.trim()); notify(`Pengguna \"${blockFor.username}\" diblokir.`); setBlockFor(null); void reload(); }
    catch (e) { notify((e as Error).message || 'Gagal memblokir pengguna.', 'error'); }
    finally { setBusy(false); }
  };
  const unblock = async (u: User) => {
    if (!(await confirmDialog({ title: 'Buka blokir', message: `Pengguna \"${u.username}\" dapat masuk dan memesan lagi.`, confirmText: 'Buka blokir' }))) return;
    try { await usersApi.block(u.uid, false); notify(`Blokir \"${u.username}\" dibuka.`); void reload(); } catch (e) { notify((e as Error).message || 'Gagal membuka blokir.', 'error'); }
  };

  return (
    <>
      <div className="admin-section-title">Pengguna</div>
      <div className="admin-section-sub">{data.length} akun terdaftar{blockedCount > 0 ? `, ${blockedCount} diblokir` : ''}</div>
      <div className="admin-toolbar"><input className="form-input" placeholder="Cari username, email, in-game..." value={q} onChange={e => setQ(e.target.value)} /></div>
      <div className="table-wrapper"><table className="admin-table">
        {error ? <Empty cols={9} text="Gagal memuat data pengguna. Periksa konfigurasi database." /> : list.length === 0 ? <Empty cols={9} text={q ? 'Tidak ada pengguna yang cocok' : 'Belum ada pengguna terdaftar'} /> : <>
          <thead><tr><th>Username</th><th>Email</th><th>Role</th><th>Status</th><th>In-Game</th><th>Pesanan</th><th>Belanja selesai</th><th>Bergabung</th><th>Aksi</th></tr></thead>
          <tbody>{list.map(u => { const st = byUid[u.uid]; return (
            <tr key={u.uid}><td style={{ fontWeight: 600 }}>{u.username || '-'}</td><td>{u.email || '-'}</td>
              <td><span className={`status-badge ${u.role === 'admin' ? 'status-process' : 'status-done'}`}>{u.role}</span></td>
              <td>{u.blocked
                ? <span className="status-badge status-cancel" title={u.blockedNote || 'Tanpa catatan'}>Diblokir</span>
                : <span className="status-badge status-done">Aktif</span>}</td>
              <td>{u.ingame || '-'}</td>
              <td>{st?.count ?? 0}</td><td>{st?.spent ? fmt(st.spent) : '—'}</td><td>{u.joined || '-'}</td>
              <td>
                {u.role !== 'admin' && (u.blocked
                  ? <button className="action-btn" onClick={() => unblock(u)}>Buka blokir</button>
                  : <button className="action-btn action-cancel" onClick={() => openBlock(u)}>Blokir</button>)}
                {' '}<button className="action-btn action-del" onClick={() => del(u)}>Hapus</button>
              </td></tr>); })}</tbody></>}
      </table></div>
      <Modal open={!!blockFor} onClose={() => !busy && setBlockFor(null)} label="Blokir pengguna">
        <div className="modal-title">Blokir {blockFor?.username}</div>
        <p className="admin-section-sub">Pengguna ini langsung keluar dari semua perangkat dan tidak dapat masuk atau memesan. Pesanan yang sudah ada tetap tersimpan. Blokir dapat dibuka kapan saja.</p>
        <label className="form-label" htmlFor="block-note">Catatan internal (opsional, tidak terlihat oleh pengguna)</label>
        <input id="block-note" className="form-input" maxLength={200} placeholder="Contoh: chargeback, spam pesanan" value={note} onChange={e => setNote(e.target.value)} />
        <div className="modal-btns">
          <button className="modal-btn modal-cancel" disabled={busy} onClick={() => setBlockFor(null)}>Batal</button>
          <button className="modal-btn modal-confirm" disabled={busy} onClick={() => void doBlock()}>{busy ? 'Memproses...' : 'Blokir'}</button>
        </div>
      </Modal>
    </>
  );
}
