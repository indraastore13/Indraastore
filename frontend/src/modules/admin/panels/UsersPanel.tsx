import { useMemo, useState } from 'react';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { fmt } from '@/core/lib/format';
import type { User } from '@/modules/auth/types';
import type { Order } from '@/modules/orders/types';
import { usersApi } from '@/modules/users/api';
import { Empty } from './shared';
import { confirmDialog } from '@/shared/components/ConfirmDialog';

export default function UsersPanel({ orders }: { orders: Order[] }) {
  const { notify } = useApp();
  const { data, error, reload } = usePoll(usersApi.list, [] as User[], [], 60000);
  const [q, setQ] = useState('');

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

  const del = async (u: User) => {
    if (!(await confirmDialog({ title: 'Hapus pengguna', message: `Profil pengguna "${u.username}" akan dihapus. Pesanan terkait tetap tersimpan.`, confirmText: 'Hapus', danger: true }))) return;
    try { await usersApi.remove(u.uid); notify(`Profil pengguna "${u.username}" berhasil dihapus.`); void reload(); } catch { notify('Gagal menghapus pengguna.', 'error'); }
  };
  return (
    <>
      <div className="admin-section-title">Pengguna</div>
      <div className="admin-section-sub">{data.length} akun terdaftar</div>
      <div className="admin-toolbar"><input className="form-input" placeholder="Cari username, email, in-game..." value={q} onChange={e => setQ(e.target.value)} /></div>
      <div className="table-wrapper"><table className="admin-table">
        {error ? <Empty cols={8} text="Gagal memuat data pengguna. Periksa konfigurasi database." /> : list.length === 0 ? <Empty cols={8} text={q ? 'Tidak ada pengguna yang cocok' : 'Belum ada pengguna terdaftar'} /> : <>
          <thead><tr><th>Username</th><th>Email</th><th>Role</th><th>In-Game</th><th>Pesanan</th><th>Belanja selesai</th><th>Bergabung</th><th>Aksi</th></tr></thead>
          <tbody>{list.map(u => { const st = byUid[u.uid]; return (
            <tr key={u.uid}><td style={{ fontWeight: 600 }}>{u.username || '-'}</td><td>{u.email || '-'}</td>
              <td><span className={`status-badge ${u.role === 'admin' ? 'status-process' : 'status-done'}`}>{u.role}</span></td><td>{u.ingame || '-'}</td>
              <td>{st?.count ?? 0}</td><td>{st?.spent ? fmt(st.spent) : '—'}</td><td>{u.joined || '-'}</td>
              <td><button className="action-btn action-del" onClick={() => del(u)}>Hapus</button></td></tr>); })}</tbody></>}
      </table></div>
    </>
  );
}
