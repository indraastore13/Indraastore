import { useMemo } from 'react';
import { byNewest, fmt } from '@/core/lib/format';
import { StatusBadge } from '@/modules/orders/components/StatusBadge';
import type { Order, Status } from '@/modules/orders/types';
import { Empty, mono } from './shared';

export default function DashboardPanel({ orders }: { orders: Order[] }) {
  const done = orders.filter(o => o.status === 'done');
  const month = new Date().toISOString().slice(0, 7);
  const sum = (l: Order[]) => l.reduce((s, o) => s + (o.price || 0), 0);
  const count = (s: Status) => orders.filter(o => o.status === s).length;
  const top = useMemo(() => {
    const m: Record<string, number> = {};
    orders.filter(o => o.status !== 'cancel').forEach(o => { const n = o.service || 'Tidak diketahui'; m[n] = (m[n] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 5);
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
      <div className="stats-grid">{cards.map(([l, v]) => <div className="stat-card" key={l}><div className="stat-card-label">{l}</div><div className="stat-card-val">{v}</div></div>)}</div>
      <div className="admin-h2">Layanan paling sering dipesan</div>
      <div className="table-wrapper"><table className="admin-table">
        {top.length === 0 ? <Empty cols={2} text="Belum ada data" /> : <><thead><tr><th>Layanan</th><th>Jumlah</th></tr></thead><tbody>{top.map(([n, c]) => <tr key={n}><td>{n}</td><td>{c}x</td></tr>)}</tbody></>}
      </table></div>
      <div className="admin-h2">Pesanan terbaru</div>
      <div className="table-wrapper"><table className="admin-table">
        {recent.length === 0 ? <Empty cols={5} text="Belum ada pesanan" /> : <><thead><tr><th>ID</th><th>User</th><th>Layanan</th><th>Harga</th><th>Status</th></tr></thead>
          <tbody>{recent.map(o => <tr key={o.id}><td style={mono}>{o.code || o.id}</td><td>{o.user}</td><td>{o.service}</td><td>{fmt(o.price)}</td><td><StatusBadge s={o.status} /></td></tr>)}</tbody></>}
      </table></div>
    </>
  );
}
