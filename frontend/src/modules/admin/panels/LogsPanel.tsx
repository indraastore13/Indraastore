import { useState } from 'react';
import { usePoll } from '@/core/hooks/usePoll';
import { ACTION_LABEL, LOG_TYPES, logsApi, type LogsPage } from '../logs';
import { Empty } from './shared';

const EMPTY: LogsPage = { logs: [], hasMore: false, page: 1, perPage: 50, keepDays: 180 };

const when = (ms: number) => new Date(ms).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });

export default function LogsPanel() {
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const { data, error, loading } = usePoll(() => logsApi.list(page, type), EMPTY, [page, type], 30000);

  const pick = (t: string) => { setType(t); setPage(1); };
  return (
    <>
      <div className="admin-section-title">Aktivitas admin</div>
      <div className="admin-section-sub">Siapa melakukan apa di panel admin. Catatan disimpan {data.keepDays} hari. Isi data akses akun tidak pernah dicatat.</div>
      <div className="admin-toolbar">
        <select className="form-input" value={type} onChange={e => pick(e.target.value)} aria-label="Jenis aktivitas">
          {LOG_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div className="table-wrapper"><table className="admin-table">
        {error ? <Empty cols={5} text="Gagal memuat catatan aktivitas. Pastikan server sudah diperbarui." /> : data.logs.length === 0 ? <Empty cols={5} text={loading ? 'Memuat...' : 'Belum ada aktivitas tercatat'} /> : <>
          <thead><tr><th>Waktu</th><th>Admin</th><th>Aksi</th><th>Sasaran</th><th>Keterangan</th></tr></thead>
          <tbody>{data.logs.map(l => (
            <tr key={l.id}>
              <td style={{ whiteSpace: 'nowrap' }}>{when(l.createdAtMs)}</td>
              <td>{l.admin || '-'}</td>
              <td>{ACTION_LABEL[l.action] ?? l.action}</td>
              <td style={{ fontWeight: 600 }}>{l.target || '-'}</td>
              <td>{l.summary || '-'}</td>
            </tr>))}</tbody></>}
      </table></div>
      {(page > 1 || data.hasMore) && (
        <div className="log-pager">
          <button className="action-btn" disabled={page <= 1 || loading} onClick={() => setPage(p => Math.max(1, p - 1))}>Lebih baru</button>
          <span className="admin-section-sub" style={{ margin: 0 }}>Halaman {page}</span>
          <button className="action-btn" disabled={!data.hasMore || loading} onClick={() => setPage(p => p + 1)}>Lebih lama</button>
        </div>
      )}
    </>
  );
}
