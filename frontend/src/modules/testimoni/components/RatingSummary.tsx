import { useMemo } from 'react';
import type { Testimoni } from '../types';

// Ringkasan rating dari semua ulasan yang dimuat: rata-rata, sebaran bintang, dan jumlah ulasan terverifikasi.
export default function RatingSummary({ items }: { items: Testimoni[] }) {
  const s = useMemo(() => {
    const dist = [0, 0, 0, 0, 0, 0];
    let sum = 0; let verified = 0;
    items.forEach(t => {
      const r = Math.max(1, Math.min(5, parseInt(String(t.rating), 10) || 5));
      dist[r]++; sum += r; if (t.verified) verified++;
    });
    return { dist, avg: items.length ? sum / items.length : 0, verified };
  }, [items]);
  if (items.length === 0) return null;
  return (
    <div className="rating-summary">
      <div className="rating-avg">
        <div className="rating-avg-num">{s.avg.toFixed(1)}</div>
        <div className="testi-stars" aria-hidden="true">{'★'.repeat(Math.round(s.avg))}{'☆'.repeat(5 - Math.round(s.avg))}</div>
        <div className="rating-avg-sub">{items.length} ulasan{s.verified > 0 ? `, ${s.verified} terverifikasi` : ''}</div>
      </div>
      <div className="rating-bars">
        {[5, 4, 3, 2, 1].map(r => (
          <div className="rating-row" key={r}>
            <span className="rating-row-label">{r}</span>
            <span className="rating-bar"><span className="rating-bar-fill" style={{ width: `${(s.dist[r] / items.length) * 100}%` }} /></span>
            <span className="rating-row-count">{s.dist[r]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
