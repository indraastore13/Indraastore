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
  const cards: [string, string | number, string][] = [
    ['Total Pesanan', orders.length, 'cyan'], ['Menunggu', count('pending'), 'gold'], ['Diproses', count('process'), 'orange'], ['Selesai', count('done'), 'green'],
    ['Pendapatan (Selesai)', fmt(sum(done)), 'green'], ['Pendapatan Bulan Ini', fmt(sum(done.filter(o => o.date?.startsWith(month)))), 'cyan'],
  ];
  return (
    <>
      <div className="admin-section-title">Dashboard</div>
      <div className="admin-section-sub">Ringkasan statistik toko hari ini</div>
      <div className="stats-grid">{cards.map(([l, v, c]) => <div className="stat-card" key={l}><div className="stat-card-label">{l}</div><div className={`stat-card-val ${c}`}>{v}</div></div>)}</div>
      <div className="admin-section-title" style={{ fontSize: '1.2rem', margin: '2rem 0 1rem' }}>Layanan Terlaris</div>
      <div className="table-wrapper"><table className="admin-table">
        {top.length === 0 ? <Empty cols={2} text="Belum ada data" /> : <><thead><tr><th>Layanan</th><th>Jumlah Pesanan</th></tr></thead><tbody>{top.map(([n, c]) => <tr key={n}><td>{n}</td><td>{c}x</td></tr>)}</tbody></>}
      </table></div>
      <div className="admin-section-title" style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Pesanan Terbaru</div>
      <div className="table-wrapper"><table className="admin-table">
        {recent.length === 0 ? <Empty cols={5} text="Belum ada pesanan" /> : <><thead><tr><th>ID</th><th>User</th><th>Layanan</th><th>Harga</th><th>Status</th></tr></thead>
          <tbody>{recent.map(o => <tr key={o.id}><td style={mono}>{o.code || o.id}</td><td>{o.user}</td><td>{o.service}</td><td>{fmt(o.price)}</td><td><StatusBadge s={o.status} /></td></tr>)}</tbody></>}
      </table></div>
    </>
  );
}
