import type { NoticeType } from '@/core/types';

export default function Notification({ msg, type, show }: { msg: string; type: NoticeType; show: boolean }) {
  return (
    <div className={`toast ${type} ${show ? 'show' : ''}`} role="status" aria-live="polite">
      {msg}
    </div>
  );
}
