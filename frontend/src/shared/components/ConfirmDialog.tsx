import { useCallback, useEffect, useRef, useState } from 'react';
import { lockScroll, unlockScroll } from '@/core/lib/scrollLock';

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  /** Tombol konfirmasi merah untuk tindakan yang tidak bisa dibatalkan. Fokus awal di tombol batal supaya Enter tidak langsung menghapus. */
  danger?: boolean;
}
interface Pending extends ConfirmOptions { resolve: (ok: boolean) => void; }

// Pengganti window.confirm dengan tampilan sendiri. Dipakai begini (di fungsi async):
//   if (!(await confirmDialog({ title: 'Hapus akun', message: 'Akun ini akan dihapus.', confirmText: 'Hapus', danger: true }))) return;
// <ConfirmHost /> harus terpasang satu kali di App. Kalau belum terpasang, jatuh kembali ke confirm bawaan browser.
let openDialog: ((p: Pending) => void) | null = null;

export function confirmDialog(o: ConfirmOptions): Promise<boolean> {
  return new Promise(resolve => {
    if (!openDialog) { resolve(window.confirm(o.message)); return; }
    openDialog({ ...o, resolve });
  });
}

export default function ConfirmHost() {
  const [p, setP] = useState<Pending | null>(null);
  const cur = useRef<Pending | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const okRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const finish = useCallback((ok: boolean) => {
    const c = cur.current;
    if (!c) return;
    cur.current = null;
    setP(null);
    c.resolve(ok);
  }, []);

  useEffect(() => {
    openDialog = n => {
      if (cur.current) cur.current.resolve(false); else opener.current = document.activeElement as HTMLElement | null;
      cur.current = n;
      setP(n);
    };
    return () => { openDialog = null; cur.current?.resolve(false); cur.current = null; };
  }, []);

  useEffect(() => {
    if (!p) return;
    lockScroll();
    (p.danger ? cancelRef : okRef).current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); finish(false); return; }
      if (e.key !== 'Tab') return;
      // fokus hanya berputar di antara dua tombol
      const a = cancelRef.current, b = okRef.current, act = document.activeElement;
      if (!a || !b) return;
      if (e.shiftKey && act === a) { e.preventDefault(); b.focus(); }
      else if (!e.shiftKey && act === b) { e.preventDefault(); a.focus(); }
      else if (act !== a && act !== b) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); unlockScroll(); opener.current?.focus(); };
  }, [p, finish]);

  if (!p) return null;
  return (
    <div className="cfm-overlay" onMouseDown={e => { if (e.target === e.currentTarget) finish(false); }}>
      <div className="cfm-box" role="alertdialog" aria-modal="true" aria-labelledby="cfm-title" aria-describedby="cfm-msg">
        <div className="cfm-title" id="cfm-title">{p.title ?? 'Konfirmasi'}</div>
        <div className="cfm-msg" id="cfm-msg">{p.message}</div>
        <div className="cfm-btns">
          <button ref={cancelRef} type="button" className="cfm-btn cfm-cancel" onClick={() => finish(false)}>{p.cancelText ?? 'Batal'}</button>
          <button ref={okRef} type="button" className={`cfm-btn cfm-ok${p.danger ? ' danger' : ''}`} onClick={() => finish(true)}>{p.confirmText ?? 'Lanjutkan'}</button>
        </div>
      </div>
    </div>
  );
}
