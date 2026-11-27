import { useMemo } from 'react';
import { byNewest, fmt, fmtShort } from '@/core/lib/format';
import { StatusBadge } from '@/modules/orders/components/StatusBadge';
import type { Order, Status } from '@/modules/orders/types';
import { orderLabel } from '@/modules/orders/label';
import { Empty, mono } from './shared';

// 7 tanggal terakhir (WIB), dari yang terlama ke hari ini, format YYYY-MM-DD seperti kolom `date` pesanan.
const lastDays = (n: number): string[] => {
  const wib = Date.now() + 7 * 3600 * 1000;
  return Array.from({ length: n }, (_, i) => new Date(wib - (n - 1 - i) * 86400000).toISOString().slice(0, 10));
};

export default function DashboardPanel({ orders, pendingOffers, goOffers }: { orders: Order[]; pendingOffers: number; goOffers: () => void }) {
  const done = orders.filter(o => o.status === 'done');
  const month = new Date().toISOString().slice(0, 7);
  const sum = (l: Order[]) => l.reduce((s, o) => s + (o.price || 0), 0);
  const count = (s: Status) => orders.filter(o => o.status === s).length;
  const top = useMemo(() => {
    const m: Record<string, number> = {};
    orders.filter(o => o.status !== 'cancel').forEach(o => { const n = o.service || 'Tidak diketahui'; m[n] = (m[n] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [orders]);
  const week = useMemo(() => {
    const days = lastDays(7);
    const vals = days.map(d => sum(done.filter(o => o.date === d)));
    return { days, vals, max: Math.max(...vals, 1) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders]);
  const recent = byNewest(orders).slice(0, 5);
  const cards: [string, string | number][] = [
    ['Total pesanan', orders.length], ['Menunggu', count('pending')], ['Diproses', count('process')], ['Selesai', count('done')],
    ['Pendapatan', fmt(sum(done))], ['Pendapatan bulan ini', fmt(sum(done.filter(o => o.date?.startsWith(month))))],
  ];
  return (
    <>
      <div className="admin-section-title">Dashboard</div>
      <div className="admin-section-sub">Ringkasan</div>
      {pendingOffers > 0 && (
        <div className="notice-box admin-alert"><span><strong>{pendingOffers} pengajuan jual akun</strong> menunggu penilaian.</span>
          <button className="action-btn action-process" onClick={goOffers}>Tinjau</button></div>
      )}
      <div className="stats-grid">{cards.map(([l, v]) => <div className="stat-card" key={l}><div className="stat-card-label">{l}</div><div className="stat-card-val">{v}</div></div>)}</div>
      <div className="admin-h2">Pendapatan 7 hari terakhir</div>
      <div className="admin-section-sub" style={{ marginBottom: '1rem' }}>Pesanan selesai, dihitung per tanggal pesanan dibuat.</div>
      <div className="week-chart" role="img" aria-label="Grafik pendapatan 7 hari terakhir">
        {week.days.map((d, i) => (
          <div className="week-col" key={d}>
            <div className="week-val">{week.vals[i] ? fmtShort(week.vals[i]) : ''}</div>
            <div className="week-bar-wrap"><div className="week-bar" style={{ height: `${Math.max(week.vals[i] ? 4 : 0, (week.vals[i] / week.max) * 100)}%` }} /></div>
            <div className="week-day">{d.slice(8)}/{d.slice(5, 7)}</div>
          </div>
        ))}
      </div>
      <div className="admin-h2">Layanan paling sering dipesan</div>
      <div className="table-wrapper"><table className="admin-table">
        {top.length === 0 ? <Empty cols={2} text="Belum ada data" /> : <><thead><tr><th>Layanan</th><th>Jumlah</th></tr></thead><tbody>{top.map(([n, c]) => <tr key={n}><td>{n}</td><td>{c}x</td></tr>)}</tbody></>}
      </table></div>
      <div className="admin-h2">Pesanan terbaru</div>
      <div className="table-wrapper"><table className="admin-table">
        {recent.length === 0 ? <Empty cols={5} text="Belum ada pesanan" /> : <><thead><tr><th>ID</th><th>User</th><th>Layanan</th><th>Harga</th><th>Status</th></tr></thead>
          <tbody>{recent.map(o => <tr key={o.id}><td style={mono}>{o.code || o.id}</td><td>{o.user}</td><td>{orderLabel(o)}</td><td>{fmt(o.price)}</td><td><StatusBadge s={o.status} /></td></tr>)}</tbody></>}
      </table></div>
    </>
  );
}
