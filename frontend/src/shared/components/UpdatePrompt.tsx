import { useEffect, useMemo, useState } from 'react';
import { useAppVersion } from '@/core/hooks/useAppVersion';
import { usePriorityDialog } from '@/core/lib/priorityDialog';
import { parseNotes } from '@/core/lib/releaseNotes';
import { checkUpdate, onAnnounce, openUpdate, type UpdateInfo } from '@/core/native/appUpdate';
import { isNative } from '@/core/native/push';
import Icon from './Icons';
import Modal from './Modal';
import './updatePrompt.css';

// "Nanti" menyembunyikan dialog untuk versi itu selama 24 jam. Pembaruan wajib (force) tidak bisa ditutup.
const SNOOZE_KEY = 'indraa_update_snooze';
const SNOOZE_MS = 24 * 60 * 60 * 1000;
const snoozed = (latest: string): boolean => {
  try { const [v, t] = (localStorage.getItem(SNOOZE_KEY) || '').split('|'); return v === latest && Date.now() - Number(t) < SNOOZE_MS; } catch { return false; }
};
const snooze = (latest: string): void => { try { localStorage.setItem(SNOOZE_KEY, `${latest}|${Date.now()}`); } catch { /* penyimpanan diblokir: dialog muncul lagi di pembukaan berikutnya */ } };

// Ketuk di luar dialog atau tombol kembali tidak menutupnya: hanya tombol "Nanti" (bukan pembaruan wajib) yang dapat menutup.
const noop = (): void => undefined;
const FALLBACK = 'Perbaikan dan peningkatan kinerja.';
const sizeMb = (b: number) => `${(b / 1048576).toFixed(1).replace('.', ',')} MB`;
const dateId = (iso: string): string => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); };

// Dipasang sekali di App. Memeriksa pembaruan beberapa detik setelah aplikasi dibuka (setelah animasi pembuka), bukan saat memuat.
export default function UpdatePrompt() {
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const cur = useAppVersion();
  useEffect(() => {
    if (!isNative()) return;
    let alive = true;
    const timer = window.setTimeout(() => {
      void checkUpdate().then(r => { if (alive && r?.update && (r.force || !snoozed(r.latest))) setInfo(r); });
    }, 4000);
    const off = onAnnounce(setInfo); // dari tombol "Periksa pembaruan" di Profil: selalu ditampilkan
    return () => { alive = false; window.clearTimeout(timer); off(); };
  }, []);

  usePriorityDialog(!!info);
  const groups = useMemo(() => parseNotes(info?.notes ?? ''), [info?.notes]);
  if (!info) return null;
  const later = () => { if (info.force) return; if (info.latest) snooze(info.latest); setInfo(null); };
  const date = info.published ? dateId(info.published) : '';
  const meta = [date && `${date}`, info.size && info.size > 0 ? sizeMb(info.size) : ''].filter(Boolean);

  return (
    <Modal open onClose={noop} className="upd-box" label="Pembaruan aplikasi">
      <div className="upd-hero">
        <span className="upd-badge">{info.force ? 'Wajib' : 'Pembaruan'}</span>
        <span className="upd-ico"><Icon name="download" size={30} /></span>
        <div className="upd-title">{info.force ? 'Pembaruan diperlukan' : 'Versi baru tersedia'}</div>
        {info.latest && (
          <div className="upd-vers" aria-label={`Versi ${cur?.version ?? ''} menjadi ${info.latest}`}>
            {cur && <span className="upd-chip">v{cur.version}</span>}
            {cur && <Icon name="arrow" size={16} />}
            <span className="upd-chip upd-chip-new">v{info.latest}</span>
          </div>
        )}
      </div>
      <div className="upd-body">
        {meta.length > 0 && <div className="upd-meta">{meta.join('  ·  ')}</div>}
        {info.force && <p className="upd-force">Versi aplikasi sudah tidak didukung. Perbarui untuk melanjutkan.</p>}
        <div className="upd-h">Yang diperbarui</div>
        <div className="upd-notes">
          {groups.length === 0 && <ul className="upd-list"><li><Icon name="orders" size={18} /><span>{FALLBACK}</span></li></ul>}
          {groups.map((g, i) => (
            <div key={i}>
              {g.title && <div className="upd-group">{g.title}</div>}
              <ul className="upd-list">{g.items.map((t, j) => <li key={j}><Icon name="orders" size={18} /><span>{t}</span></li>)}</ul>
            </div>
          ))}
        </div>
      </div>
      <div className="upd-actions">
        <button className="upd-btn upd-btn-main" onClick={() => { void openUpdate(info.url); }}><Icon name="download" size={18} />Perbarui</button>
        {!info.force && <button className="upd-btn upd-btn-later" onClick={later}>Nanti</button>}
      </div>
    </Modal>
  );
}
