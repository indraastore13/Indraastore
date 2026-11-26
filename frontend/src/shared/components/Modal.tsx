import { useEffect, useRef, type ReactNode } from 'react';
import { lockScroll, unlockScroll } from '@/core/lib/scrollLock';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Dialog yang sedang terbuka, berurutan sesuai waktu dibuka. Esc dan Tab hanya ditangani dialog paling atas.
const stack: symbol[] = [];

interface Props { open: boolean; onClose: () => void; children: ReactNode; className?: string; label?: string }

export default function Modal({ open, onClose, children, className = '', label }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const id = Symbol('modal');
    stack.push(id);
    const opener = document.activeElement as HTMLElement | null;
    lockScroll();
    boxRef.current?.focus(); // fokus ke kotak dialog (bukan input pertama) supaya keyboard HP tidak langsung muncul

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== id) return;
      if (document.querySelector('.cfm-overlay')) return; // dialog konfirmasi sedang terbuka: dia yang menangani Esc dan Tab
      if (e.key === 'Escape') { e.preventDefault(); closeRef.current(); return; }
      if (e.key !== 'Tab') return;
      const box = boxRef.current;
      if (!box) return;
      const items = Array.from(box.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(el => el.offsetParent !== null);
      if (items.length === 0) { e.preventDefault(); box.focus(); return; }
      const first = items[0], last = items[items.length - 1], act = document.activeElement;
      if (!box.contains(act) || (e.shiftKey && (act === first || act === box))) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (!e.shiftKey && act === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      const i = stack.indexOf(id);
      if (i >= 0) stack.splice(i, 1);
      unlockScroll();
      if (opener && document.contains(opener)) opener.focus(); // kembalikan fokus ke tombol pembuka
    };
  }, [open]);

  return (
    <div className={`modal-overlay ${open ? 'active' : ''}`} onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={boxRef} className={`modal-box ${className}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>{children}</div>
    </div>
  );
}
