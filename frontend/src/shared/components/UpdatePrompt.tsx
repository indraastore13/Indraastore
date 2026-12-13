import { useEffect, useState } from 'react';
import { checkUpdate, onAnnounce, openUpdate, type UpdateInfo } from '@/core/native/appUpdate';
import { isNative } from '@/core/native/push';
import Modal from './Modal';
import './updatePrompt.css';

// "Nanti" menyembunyikan dialog untuk versi itu selama 24 jam. Update wajib (force) tidak bisa ditutup.
const SNOOZE_KEY = 'indraa_update_snooze';
const SNOOZE_MS = 24 * 60 * 60 * 1000;
const snoozed = (latest: string): boolean => {
  try { const [v, t] = (localStorage.getItem(SNOOZE_KEY) || '').split('|'); return v === latest && Date.now() - Number(t) < SNOOZE_MS; } catch { return false; }
};
const snooze = (latest: string): void => { try { localStorage.setItem(SNOOZE_KEY, `${latest}|${Date.now()}`); } catch { /* penyimpanan diblokir: dialog muncul lagi di pembukaan berikutnya */ } };

// Dipasang sekali di App. Memeriksa update beberapa detik setelah aplikasi dibuka (setelah animasi pembuka), bukan saat memuat.
export default function UpdatePrompt() {
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  useEffect(() => {
    if (!isNative()) return;
    let alive = true;
    const timer = window.setTimeout(() => {
      void checkUpdate().then(r => { if (alive && r?.update && (r.force || !snoozed(r.latest))) setInfo(r); });
    }, 4000);
    const off = onAnnounce(setInfo); // dari tombol "Cek pembaruan" di Profil: selalu ditampilkan
    return () => { alive = false; window.clearTimeout(timer); off(); };
  }, []);

  if (!info) return null;
  const later = () => { if (info.force) return; if (info.latest) snooze(info.latest); setInfo(null); };
  return (
    <Modal open onClose={later} className="upd-box" label="Pembaruan aplikasi">
      <div className="modal-title">{info.force ? 'Pembaruan diperlukan' : 'Versi baru tersedia'}</div>
      {info.latest && <p className="upd-ver">Indraa Store versi {info.latest}</p>}
      {info.force && <p className="upd-force">Versi aplikasi di ponsel Anda sudah terlalu lama. Perbarui terlebih dahulu agar aplikasi tetap berfungsi.</p>}
      {info.notes && <div className="upd-notes">{info.notes}</div>}
      <div className="modal-btns">
        {!info.force && <button className="modal-btn modal-cancel" onClick={later}>Nanti</button>}
        <button className="modal-btn modal-confirm" onClick={() => { void openUpdate(info.url); }}>Perbarui sekarang</button>
      </div>
    </Modal>
  );
}
