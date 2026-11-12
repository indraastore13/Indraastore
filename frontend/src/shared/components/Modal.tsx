import type { ReactNode } from 'react';

export default function Modal({ open, onClose, children, className = '' }: { open: boolean; onClose: () => void; children: ReactNode; className?: string }) {
  return (
    <div className={`modal-overlay ${open ? 'active' : ''}`} onClick={onClose}>
      <div className={`modal-box ${className}`} onClick={e => e.stopPropagation()}>{children}</div>
    </div>
  );
}
