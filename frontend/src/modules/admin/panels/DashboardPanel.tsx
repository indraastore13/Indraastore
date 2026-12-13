import { useMemo, useState } from 'react';
import { byNewest, fmt, fmtShort } from '@/core/lib/format';
import { StatusBadge } from '@/modules/orders/components/StatusBadge';
import type { Order, Status } from '@/modules/orders/types';
import { orderLabel } from '@/modules/orders/label';
import { Empty, mono } from './shared';

// Semua tanggal memakai format YYYY-MM-DD (WIB), sama dengan kolom `date` pesanan, jadi bisa dibandingkan sebagai teks.
const DAY = 86400000;
const toMs = (d: string) => Date.parse(d + 'T00:00:00Z');
const toStr = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const todayWib = () => toStr(Date.now() + 7 * 3600 * 1000);
const addDays = (d: string, n: number) => toStr(toMs(d) + n * DAY);
const daysBetween = (a: string, b: string) => Math.round((toMs(b) - toMs(a)) / DAY) + 1; // jumlah hari, kedua ujung ikut
const dm = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;

type Preset = '7' | '30' | '90' | 'month' | 'all' | 'custom';
const PRESETS: [Preset, string][] = [['7', '7 hari'], ['30', '30 hari'], ['90', '90 hari'], ['month', 'Bulan ini'], ['all', 'Semua'], ['custom', 'Pilih tanggal']];

interface Bucket { from: string; to: string; label: string; }

// Pecah rentang jadi batang grafik: harian (sampai 31 hari), mingguan (sampai 18 minggu), selebihnya bulanan (maks 24 bulan terakhir).
function buckets(from: string, to: string): { list: Bucket[]; unit: string } {
  const n = daysBetween(from, to);
  if (n <= 31) return { unit: 'harian', list: Array.from({ length: n }, (_, i) => { const d = addDays(from, i); return { from: d, to: d, label: dm(d) }; }) };
  if (n <= 126) {
    const list: Bucket[] = [];
    for (let s = from; s <= to; s = addDays(s, 7)) { const e = addDays(s, 6); list.push({ from: s, to: e > to ? to : e, label: dm(s) }); }
    return { unit: 'mingguan', list };
  }
  const list: Bucket[] = [];
  let y = Number(from.slice(0, 4)), m = Number(from.slice(5, 7));
  const endY = Number(to.slice(0, 4)), endM = Number(to.slice(5, 7));
  while (y < endY || (y === endY && m <= endM)) {
    const first = `${y}-${String(m).padStart(2, '0')}-01`;
    const last = toStr(Date.UTC(y, m, 0)); // hari ke-0 bulan berikutnya = hari terakhir bulan ini
    list.push({ from: first, to: last, label: `${String(m).padStart(2, '0')}/${String(y).slice(2)}` });
    m++; if (m > 12) { m = 1; y++; }
  }
  return { unit: 'bulanan', list: list.slice(-24) };
}

export default function DashboardPanel({ orders, pendingOffers, goOffers, goOrders }: { orders: Order[]; pendingOffers: number; goOffers: () => void; goOrders: (f: Status) => void }) {
  const today = todayWib();
  const [preset, setPreset] = useState<Preset>('30');
  const [cFrom, setCFrom] = useState(() => addDays(today, -29));
  const [cTo, setCTo] = useState(today);

  // rentang aktif [from, to]
  const range = useMemo(() => {
    const earliest = orders.reduce((m, o) => (o.date && o.date < m ? o.date : m), today);
    let from: string, to = today;
    if (preset === '7' || preset === '30' || preset === '90') from = addDays(today, -(Number(preset) - 1));
    else if (preset === 'month') from = today.slice(0, 8) + '01';
    else if (preset === 'all') from = earliest;
    else { from = cFrom <= cTo ? cFrom : cTo; to = cFrom <= cTo ? cTo : cFrom; }
    return { from, to, days: daysBetween(from, to) };
  }, [preset, cFrom, cTo, orders, today]);

  const inRange = (o: Order, from: string, to: string) => !!o.date && o.date >= from && o.date <= to;
  const list = useMemo(() => orders.filter(o => inRange(o, range.from, range.to)), [orders, range]);
  const done = useMemo(() => list.filter(o => o.status === 'done'), [list]);
  const sum = (l: Order[]) => l.reduce((s, o) => s + (o.price || 0), 0);
  const count = (s: Status) => list.filter(o => o.status === s).length;
  const revenue = sum(done);

  // periode pembanding: rentang sama panjang tepat sebelum rentang aktif (tidak dipakai untuk "Semua")
  const prevRevenue = useMemo(() => {
    if (preset === 'all') return null;
    const pTo = addDays(range.from, -1), pFrom = addDays(range.from, -range.days);
    return sum(orders.filter(o => o.status === 'done' && inRange(o, pFrom, pTo)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, range, preset]);
  const delta = prevRevenue === null ? '' : prevRevenue === 0 ? (revenue > 0 ? 'Periode sebelumnya Rp 0' : '') : `${revenue >= prevRevenue ? '▲' : '▼'} ${Math.abs(Math.round(((revenue - prevRevenue) / prevRevenue) * 100))}% dari periode sebelumnya`;

  const top = useMemo(() => {
    const m: Record<string, number> = {};
    list.filter(o => o.status !== 'cancel').forEach(o => { const n = o.service || 'Tidak diketahui'; m[n] = (m[n] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [list]);

  const chart = useMemo(() => {
    const { list: bs, unit } = buckets(range.from, range.to);
    const vals = bs.map(b => sum(done.filter(o => o.date >= b.from && o.date <= b.to)));
    return { bs, unit, vals, max: Math.max(...vals, 1) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, range]);
  const step = Math.max(1, Math.ceil(chart.bs.length / 10)); // label sumbu hanya tiap beberapa batang supaya tidak berdesakan
  const dense = chart.bs.length > 14;

  const recent = byNewest(orders).slice(0, 5);
  const cards: [string, string | number, string?][] = [
    ['Total pesanan', list.length], ['Menunggu', count('pending'), count('pending') > 0 ? 'Buka daftar' : undefined], ['Diproses', count('process'), count('process') > 0 ? 'Buka daftar' : undefined], ['Selesai', count('done')],
    ['Pendapatan', fmt(revenue), delta], ['Rata-rata per hari', fmt(Math.round(revenue / range.days))],
  ];
  const rangeText = range.from === range.to ? dm(range.from) : `${range.from} s/d ${range.to}`;
  const customBad = preset === 'custom' && (!cFrom || !cTo);

  return (
    <>
      <div className="admin-section-title">Dashboard</div>
      <div className="admin-section-sub">Ringkasan untuk {rangeText} ({range.days} hari)</div>
      <div className="range-bar" role="group" aria-label="Rentang tanggal">
        {PRESETS.map(([k, l]) => <button key={k} className={`range-chip ${preset === k ? 'active' : ''}`} aria-pressed={preset === k} onClick={() => setPreset(k)}>{l}</button>)}
      </div>
      {preset === 'custom' && (
        <div className="range-custom">
          <label>Dari <input type="date" className="form-input" value={cFrom} max={today} onChange={e => setCFrom(e.target.value)} /></label>
          <label>Sampai <input type="date" className="form-input" value={cTo} max={today} onChange={e => setCTo(e.target.value)} /></label>
          {customBad && <span className="admin-section-sub" style={{ margin: 0 }}>Isi kedua tanggal.</span>}
        </div>
      )}
      {pendingOffers > 0 && (
        <div className="notice-box admin-alert"><span><strong>{pendingOffers} pengajuan jual akun</strong> menunggu penilaian.</span>
          <button className="action-btn action-process" onClick={goOffers}>Tinjau</button></div>
      )}
      <div className="stats-grid">{cards.map(([l, v, sub]) => {
        const target: Status | null = l === 'Menunggu' && sub ? 'pending' : l === 'Diproses' && sub ? 'process' : null;
        const inner = <><div className="stat-card-label">{l}</div><div className="stat-card-val">{v}</div>{sub && <div className="stat-card-sub">{sub}</div>}</>;
        return target ? <button type="button" className="stat-card stat-card-link" key={l} onClick={() => goOrders(target)}>{inner}</button> : <div className="stat-card" key={l}>{inner}</div>;
      })}</div>
      <div className="admin-h2">Pendapatan ({chart.unit})</div>
      <div className="admin-section-sub" style={{ marginBottom: '1rem' }}>Pesanan selesai, dihitung per tanggal pesanan dibuat.</div>
      <div className={`week-chart ${dense ? 'dense' : ''}`} role="img" aria-label={`Grafik pendapatan ${chart.unit}, ${rangeText}`}>
        {chart.bs.map((b, i) => (
          <div className="week-col" key={b.from} title={`${b.label}: ${fmt(chart.vals[i])}`}>
            <div className="week-val">{chart.vals[i] ? fmtShort(chart.vals[i]) : ''}</div>
            <div className="week-bar-wrap"><div className="week-bar" style={{ height: `${Math.max(chart.vals[i] ? 4 : 0, (chart.vals[i] / chart.max) * 100)}%` }} /></div>
            <div className="week-day">{i % step === 0 ? b.label : ''}</div>
          </div>
        ))}
      </div>
      <div className="admin-h2">Layanan paling sering dipesan</div>
      <div className="table-wrapper"><table className="admin-table">
        {top.length === 0 ? <Empty cols={2} text="Belum ada data di rentang ini" /> : <><thead><tr><th>Layanan</th><th>Jumlah</th></tr></thead><tbody>{top.map(([n, c]) => <tr key={n}><td>{n}</td><td>{c}x</td></tr>)}</tbody></>}
      </table></div>
      <div className="admin-h2">Pesanan terbaru</div>
      <div className="table-wrapper"><table className="admin-table">
        {recent.length === 0 ? <Empty cols={5} text="Belum ada pesanan" /> : <><thead><tr><th>ID</th><th>User</th><th>Layanan</th><th>Harga</th><th>Status</th></tr></thead>
          <tbody>{recent.map(o => <tr key={o.id}><td style={mono}>{o.code || o.id}</td><td>{o.user}</td><td>{orderLabel(o)}</td><td>{fmt(o.price)}</td><td><StatusBadge s={o.status} /></td></tr>)}</tbody></>}
      </table></div>
    </>
  );
}
