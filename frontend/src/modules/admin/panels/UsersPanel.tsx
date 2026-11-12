import { ADMIN_EMAILS } from '@/core/config';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import type { User } from '@/modules/auth/types';
import { usersApi } from '@/modules/users/api';
import { Empty } from './shared';

export default function UsersPanel() {
  const { notify } = useApp();
  const { data, error, reload } = usePoll(usersApi.list, [] as User[], [], 60000);
  const del = async (u: User) => {
    if (!window.confirm(`Hapus profil pengguna "${u.username}"? Pesanan mereka tetap tersimpan.`)) return;
    try { await usersApi.remove(u.uid); notify(`Profil pengguna "${u.username}" berhasil dihapus.`); void reload(); } catch { notify('Gagal menghapus pengguna.', 'error'); }
  };
  return (
    <>
      <div className="admin-section-title">Data Pengguna</div>
      <div className="admin-section-sub">Seluruh akun terdaftar di sistem</div>
      <div className="table-wrapper"><table className="admin-table">
        {error ? <Empty cols={6} text="Gagal memuat data pengguna. Periksa konfigurasi database." /> : data.length === 0 ? <Empty cols={6} text="Belum ada pengguna terdaftar" /> : <>
          <thead><tr><th>Username</th><th>Email</th><th>Role</th><th>In-Game</th><th>Bergabung</th><th>Aksi</th></tr></thead>
          <tbody>{data.map(u => { const adm = ADMIN_EMAILS.includes(u.email); return (
            <tr key={u.uid}><td style={{ fontWeight: 600 }}>{u.username || '-'}</td><td>{u.email || '-'}</td>
              <td><span className={`status-badge ${adm ? 'status-process' : 'status-done'}`}>{adm ? 'admin' : 'user'}</span></td><td>{u.ingame || '-'}</td><td>{u.joined || '-'}</td>
              <td><button className="action-btn action-del" onClick={() => del(u)}>Hapus Profil</button></td></tr>); })}</tbody></>}
      </table></div>
    </>
  );
}
