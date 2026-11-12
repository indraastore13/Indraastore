import { csv } from '@/core/lib/format';

export default function DetailSection({ label, value, cls = '' }: { label: string; value?: string; cls?: string }) {
  if (!value) return null;
  return (
    <div className="acc-detail-section"><div className="acc-detail-label">{label}</div>
      <div className="acc-detail-chips">{csv(value).map(v => <span key={v} className={`acc-detail-chip ${cls}`}>{v}</span>)}</div></div>
  );
}
