import type { NoticeType } from '@/core/types';

export default function Notification({ msg, type, show }: { msg: string; type: NoticeType; show: boolean }) {
  return (
    <div className={`notification ${type} ${show ? 'show' : ''}`}>
      <span className="notif-icon">{type === 'success' ? '✓' : '✗'}</span>
      <span className="notif-text">{msg}</span>
    </div>
  );
}
