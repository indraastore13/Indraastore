import { useMemo, useState } from 'react';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { useAppVersion } from '@/core/hooks/useAppVersion';
import { fmt } from '@/core/lib/format';
import { announceUpdate, checkUpdate } from '@/core/native/appUpdate';
import { ordersApi } from '@/modules/orders/api';
import type { Order } from '@/modules/orders/types';

interface Props {
  onUpdateProfile: (username: string, ingame: string) => Promise<boolean>;
  onChangePassword: (oldPassword: string, newPassword: string) => Promise<boolean>;
}

export default function ProfilePage({ onUpdateProfile, onChangePassword }: Props) {
  const { user, notify } = useApp();
  const { data: orders, loaded } = usePoll(user ? ordersApi.mine : null, [] as Order[], [user?.uid], 30000);
  const [username, setUsername] = useState(user?.username || '');
  const [ingame, setIngame] = useState(user?.ingame || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [pw, setPw] = useState({ old: '', next: '', again: '' });
  const [savingPw, setSavingPw] = useState(false);
  const appVer = useAppVersion(); // hanya terisi di aplikasi Android
  const [checking, setChecking] = useState(false);
  const checkNow = async () => {
    setChecking(true);
    const r = await checkUpdate();
    setChecking(false);
    if (!r) notify('Tidak dapat memeriksa pembaruan. Coba lagi nanti.', 'error');
    else if (r.update) announceUpdate(r);
    else notify('Anda sudah memakai versi terbaru.', 'success');
  };

  const stats = useMemo(() => {
    const done = orders.filter(o => o.status === 'done');
    return {
      total: orders.length,
      active: orders.filter(o => o.status === 'pending' || o.status === 'process').length,
      done: done.length,
      spent: done.reduce((s, o) => s + (o.price || 0), 0),
    };
  }, [orders]);

  if (!user) return null;
  const dirty = username.trim() !== user.username || ingame.trim() !== (user.ingame || '');

  const saveProfile = async () => {
    setSavingProfile(true);
    try { await onUpdateProfile(username.trim(), ingame.trim()); } finally { setSavingProfile(false); }
  };
  const savePassword = async () => {
    if (pw.next !== pw.again) { notify('Konfirmasi kata sandi baru tidak sama.', 'error'); return; }
    setSavingPw(true);
    try { if (await onChangePassword(pw.old, pw.next)) setPw({ old: '', next: '', again: '' }); } finally { setSavingPw(false); }
  };

  const cards: [string, string | number][] = [['Total pesanan', loaded ? stats.total : '—'], ['Sedang berjalan', loaded ? stats.active : '—'], ['Selesai', loaded ? stats.done : '—'], ['Total belanja selesai', loaded ? fmt(stats.spent) : '—']];

  return (
    <div className="orders-page">
      <div className="profile-head">
        <div className="profile-avatar" aria-hidden="true">{(user.username || '?').slice(0, 1).toUpperCase()}</div>
        <div className="profile-id">
          <div className="page-title" style={{ marginBottom: 0 }}>{user.username}</div>
          <div className="profile-email">{user.email}</div>
          <div className="profile-tags">
            <span className={`status-badge ${user.role === 'admin' ? 'status-process' : 'status-done'}`}>{user.role === 'admin' ? 'Admin' : 'Member'}</span>
            {user.joined && <span className="profile-joined">Bergabung {user.joined}</span>}
          </div>
        </div>
      </div>

      <div className="stats-grid profile-stats">
        {cards.map(([l, v]) => <div className="stat-card" key={l}><div className="stat-card-label">{l}</div><div className="stat-card-val profile-val">{v}</div></div>)}
      </div>

      <div className="checkout-form profile-card">
        <div className="acc-form-title">Data profil</div>
        <div className="form-group"><label className="form-label">Email</label>
          <input className="form-input" value={user.email} readOnly disabled />
          <div className="auth-hint" style={{ margin: '0.4rem 0 0' }}>Email tidak dapat diubah karena digunakan untuk masuk dan sudah terverifikasi.</div></div>
        <div className="form-group"><label className="form-label">Username</label>
          <input className="form-input" value={username} maxLength={32} autoComplete="username" onChange={e => setUsername(e.target.value)} /></div>
        <div className="form-group"><label className="form-label">Username in-game (Blox Fruits)</label>
          <input className="form-input" value={ingame} maxLength={32} onChange={e => setIngame(e.target.value)} />
          <div className="auth-hint" style={{ margin: '0.4rem 0 0' }}>Otomatis terisi saat checkout.</div></div>
        <button className="btn-primary" disabled={!dirty || savingProfile} onClick={saveProfile}>{savingProfile ? 'Menyimpan...' : 'Simpan Profil'}</button>
      </div>

      <div className="checkout-form profile-card">
        <div className="acc-form-title">Ganti kata sandi</div>
        <div className="form-group"><label className="form-label">Kata sandi lama</label>
          <input className="form-input" type="password" autoComplete="current-password" value={pw.old} onChange={e => setPw({ ...pw, old: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Kata sandi baru</label>
          <input className="form-input" type="password" autoComplete="new-password" maxLength={71} value={pw.next} onChange={e => setPw({ ...pw, next: e.target.value })} placeholder="Minimal 6 karakter" /></div>
        <div className="form-group"><label className="form-label">Ulangi kata sandi baru</label>
          <input className="form-input" type="password" autoComplete="new-password" maxLength={71} value={pw.again} onChange={e => setPw({ ...pw, again: e.target.value })} /></div>
        <div className="auth-hint" style={{ margin: '0 0 0.9rem' }}>Setelah diganti, perangkat lain yang sedang masuk akan otomatis keluar.</div>
        <button className="btn-primary" disabled={!pw.old || !pw.next || savingPw} onClick={savePassword}>{savingPw ? 'Menyimpan...' : 'Ganti kata sandi'}</button>
      </div>

      {appVer && (
        <div className="checkout-form profile-card">
          <div className="acc-form-title">Aplikasi</div>
          <div className="auth-hint" style={{ margin: '0 0 0.9rem' }}>Versi {appVer.version} (build {appVer.build})</div>
          <button className="btn-secondary" disabled={checking} onClick={checkNow}>{checking ? 'Memeriksa...' : 'Periksa pembaruan'}</button>
        </div>
      )}
    </div>
  );
}
