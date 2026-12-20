import { useEffect, useState } from 'react';
import { useApp } from '@/core/context';
import { priorityDialogOpen, usePriorityDialog } from '@/core/lib/priorityDialog';
import { askNotifPermission, isNative, notifState } from '@/core/native/push';
import Icon from './Icons';
import Modal from './Modal';
import './notifPrompt.css';

// Muncul sekali setelah aplikasi baru dipasang (sebelum login), supaya izin notifikasi sudah diberikan sejak awal.
// Dialog izin sistem Android baru muncul setelah pengguna menekan "Aktifkan". Bila ditolak, permintaan di dalam aplikasi tidak diulang
// (alur login tetap bisa menanyakan izin sistem sendiri).
const KEY = 'indraa_notif_asked';
const asked = (): boolean => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
const mark = (): void => { try { localStorage.setItem(KEY, '1'); } catch { /* penyimpanan diblokir: ditanya lagi di pembukaan berikutnya */ } };

const noop = (): void => undefined; // hanya tombol yang menutup dialog
const POINTS: string[] = [
  'Perubahan status pesanan.',
  'Informasi terkait akun.',
];

export default function NotifPrompt() {
  const { notify } = useApp();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  usePriorityDialog(open);
  useEffect(() => {
    if (!isNative() || asked()) return;
    let alive = true;
    let timer = 0;
    // Tunggu animasi pembuka dan dialog pembaruan (bila ada) selesai, agar dua dialog tidak bertumpuk.
    const attempt = (n: number) => {
      timer = window.setTimeout(async () => {
        if (!alive) return;
        if (priorityDialogOpen() && n < 6) { attempt(n + 1); return; }
        const s = await notifState();
        if (!alive) return;
        if (s !== 'prompt') { mark(); return; } // sudah diizinkan atau ditolak: tidak perlu bertanya lagi
        setOpen(true);
      }, n === 0 ? 6000 : 5000);
    };
    attempt(0);
    return () => { alive = false; window.clearTimeout(timer); };
  }, []);

  if (!open) return null;
  const skip = () => { mark(); setOpen(false); };
  const enable = async () => {
    setBusy(true);
    mark();
    const ok = await askNotifPermission();
    setBusy(false);
    setOpen(false);
    notify(ok ? 'Notifikasi aktif.' : 'Notifikasi belum aktif. Izin dapat diubah di pengaturan ponsel.', ok ? 'success' : 'error');
  };

  return (
    <Modal open onClose={noop} className="np-box" label="Aktifkan notifikasi">
      <div className="np-hero">
        <span className="np-ico"><Icon name="bolt" size={30} /></span>
        <div className="np-title">Aktifkan notifikasi</div>
        <div className="np-sub">Izinkan notifikasi untuk menerima informasi pesanan.</div>
      </div>
      <ul className="np-list">
        {POINTS.map(t => <li key={t}><Icon name="orders" size={18} /><span>{t}</span></li>)}
      </ul>
      <div className="np-actions">
        <button className="np-btn np-btn-main" onClick={() => { void enable(); }} disabled={busy}>{busy ? 'Memproses...' : 'Aktifkan'}</button>
        <button className="np-btn np-btn-later" onClick={skip} disabled={busy}>Nanti</button>
      </div>
    </Modal>
  );
}
