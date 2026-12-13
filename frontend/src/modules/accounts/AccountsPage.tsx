import { useEffect, useMemo, useState } from 'react';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { byNewest, csv, fmt } from '@/core/lib/format';
import { waDisplay, waUrl } from '@/core/lib/contact';
import { accountShareUrl, shareLink } from '@/core/lib/share';
import Modal from '@/shared/components/Modal';
import SkeletonCards from '@/shared/components/Skeleton';
import { accountsApi } from './api';
import DetailSection from './components/DetailSection';
import type { Account } from './types';
import { effectiveAccStatus } from './utils';

const SORTS = [['newest', 'Terbaru'], ['price_asc', 'Harga Terendah'], ['price_desc', 'Harga Tertinggi'], ['level_desc', 'Level Tertinggi']] as const;
const LABEL = { tersedia: 'Tersedia', reserved: 'Reserved', terjual: 'Terjual' };

// Rentang filter (ubah angkanya di sini bila perlu). Level 0 / kosong dianggap belum diisi dan tidak masuk rentang mana pun.
type RangeKey = 'all' | 'a' | 'b' | 'c';
const PRICE_FILTERS: [RangeKey, string, (n: number) => boolean][] = [
  ['all', 'Semua', () => true], ['a', '< 100 rb', n => n < 100000], ['b', '100 – 500 rb', n => n >= 100000 && n <= 500000], ['c', '> 500 rb', n => n > 500000],
];
const LEVEL_FILTERS: [RangeKey, string, (n: number) => boolean][] = [
  ['all', 'Semua', () => true], ['a', '≤ 700', n => n > 0 && n <= 700], ['b', '700 – 1500', n => n > 700 && n <= 1500], ['c', '1500+', n => n > 1500],
];

export default function AccountsPage() {
  const { user, navigate, notify, accountId, openAccount, closeAccount } = useApp();
  const { data, error, loaded, reload } = usePoll(accountsApi.list, [] as Account[], []);
  const loadFailed = loaded && !!error && data.length === 0; // gagal memuat dan belum ada data lama untuk ditampilkan
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<(typeof SORTS)[number][0]>('newest');
  const sel = accountId ? data.find(a => a.id === accountId) ?? null : null; // akun yang dibuka lewat alamat /akun/<id>
  const [price, setPrice] = useState<RangeKey>('all');
  const [lvl, setLvl] = useState<RangeKey>('all');
  const [onlyAvail, setOnlyAvail] = useState(false);
  const filtersOn = price !== 'all' || lvl !== 'all' || onlyAvail;
  const resetFilters = () => { setPrice('all'); setLvl('all'); setOnlyAvail(false); };

  // Link ke akun yang sudah tidak ada (terjual lalu dihapus, atau alamat salah): beri tahu, lalu kembali ke daftar.
  useEffect(() => {
    if (accountId && loaded && !loadFailed && !data.some(a => a.id === accountId)) {
      notify('Akun tidak ditemukan. Mungkin sudah terjual dan dihapus dari daftar.', 'error');
      closeAccount(true);
    }
  }, [accountId, loaded, loadFailed, data, notify, closeAccount]);

  const list = useMemo(() => {
    const s = q.toLowerCase();
    const inPrice = PRICE_FILTERS.find(x => x[0] === price)![2];
    const inLevel = LEVEL_FILTERS.find(x => x[0] === lvl)![2];
    const f = data.filter(a => (!s || [a.nama, a.permanent, a.fruitInv, a.gamepass].some(t => (t || '').toLowerCase().includes(s)))
      && inPrice(a.harga) && inLevel(a.level || 0) && (!onlyAvail || effectiveAccStatus(a) === 'tersedia'));
    if (sort === 'price_asc') return [...f].sort((a, b) => a.harga - b.harga);
    if (sort === 'price_desc') return [...f].sort((a, b) => b.harga - a.harga);
    if (sort === 'level_desc') return [...f].sort((a, b) => (b.level || 0) - (a.level || 0));
    return byNewest(f);
  }, [data, q, sort, price, lvl, onlyAvail]);

  const buy = async (a: Account) => {
    if (!user) { notify('Silakan masuk terlebih dahulu untuk membeli akun.', 'error'); navigate('auth'); return; }
    // Reservasi juga membuat pesanan (tampil di halaman Pesanan). Untuk akun yang sudah Anda reservasi, server
    // mengembalikan pesanan yang sama, jadi memanggilnya lagi aman.
    let code = '';
    if (effectiveAccStatus(a) !== 'terjual') {
      try { const r = await accountsApi.reserve(a.id); code = r.order?.code ?? ''; }
      catch { notify('Akun ini baru saja direservasi atau terjual. Silakan pilih akun lain.', 'error'); void reload(); return; }
    }
    window.location.href = waUrl(`Halo Indraa Store, saya tertarik membeli akun:\n\n${a.nama}\nLevel: ${a.level}\nHarga: ${fmt(a.harga)}${code ? `\nKode pesanan: ${code}` : ''}\n\nApakah masih tersedia?`);
    closeAccount(true); void reload();
  };

  const share = async (a: Account) => {
    const r = await shareLink({ title: `${a.nama} | Indraa Store`, text: `${a.nama}, Level ${a.level || '—'}, ${fmt(a.harga)}`, url: accountShareUrl(a.id) });
    if (r === 'copied') notify('Link akun disalin.');
    else if (r === 'failed') notify('Gagal membagikan tautan. Salin alamat dari kolom alamat peramban.', 'error');
  };

  const st = sel ? effectiveAccStatus(sel) : 'tersedia';
  const byOthers = !!sel && st === 'reserved' && !(user && sel.reservedBy === user.uid);

  return (
    <div className="orders-page">
      <div className="page-title">Akun</div>
      <div className="page-subtitle">Daftar akun Blox Fruits yang dijual. Punya akun yang ingin dijual? <button className="btn-link" style={{ fontSize: 'inherit' }} onClick={() => navigate('sell')}>Ajukan di sini</button></div>
      <div className="acc-toolbar">
        <input className="form-input" placeholder="Cari akun..." value={q} onChange={e => setQ(e.target.value)} />
        <select className="form-input" value={sort} onChange={e => setSort(e.target.value as typeof sort)}>
          {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div className="acc-filters">
        <div className="acc-filter-group"><span className="acc-filter-label">Harga</span>
          {PRICE_FILTERS.map(([k, l]) => <button key={k} className={`filter-btn ${price === k ? 'active' : ''}`} onClick={() => setPrice(k)}>{l}</button>)}</div>
        <div className="acc-filter-group"><span className="acc-filter-label">Level</span>
          {LEVEL_FILTERS.map(([k, l]) => <button key={k} className={`filter-btn ${lvl === k ? 'active' : ''}`} onClick={() => setLvl(k)}>{l}</button>)}</div>
        <div className="acc-filter-group">
          <button className={`filter-btn ${onlyAvail ? 'active' : ''}`} onClick={() => setOnlyAvail(v => !v)}>Tersedia saja</button>
          {filtersOn && <button className="btn-link" onClick={resetFilters}>Reset filter</button>}
        </div>
        {(filtersOn || q) && loaded && <div className="acc-filter-count">Menampilkan {list.length} dari {data.length} akun</div>}
      </div>
      <div className="acc-cards-grid">
        {!loaded && <SkeletonCards kind="acc" count={6} />}
        {loadFailed && (
          <div className="empty-state" style={{ gridColumn: '1/-1' }} role="alert">
            <p>Gagal memuat daftar akun. Periksa koneksi internet Anda lalu coba lagi.</p>
            <button className="btn-primary" style={{ marginTop: '1rem' }} onClick={() => void reload()}>Coba lagi</button>
          </div>
        )}
        {loaded && !loadFailed && list.length === 0 && <div className="empty-state" style={{ gridColumn: '1/-1' }}><p>{q || filtersOn ? 'Akun tidak ditemukan.' : 'Belum ada akun yang dijual saat ini.'}</p></div>}
        {list.map(a => {
          const d = effectiveAccStatus(a);
          const img = csv(a.foto)[0];
          const tags = [...csv(a.gamepass).slice(0, 2), ...csv(a.permanent).slice(0, 2)].slice(0, 4);
          return (
            <div className="acc-card" key={a.id} onClick={() => openAccount(a.id)}>
              <div className="acc-card-img-wrap">
                {img ? <img className="acc-card-img" src={img} alt={a.nama} loading="lazy" onError={e => (e.currentTarget.style.display = 'none')} />
                     : <div className="acc-card-img-placeholder">Tanpa Foto</div>}
                <div className={`acc-status-pill acc-status-${d}`}>{LABEL[d]}</div>
              </div>
              <div className="acc-card-body">
                <div className="acc-card-name">{a.nama}</div>
                <div className="acc-card-level">Level {a.level || '—'}</div>
                {tags.length > 0 && <div className="acc-card-tags">{tags.map(t => <span key={t} className="acc-tag">{t}</span>)}</div>}
                <div className="acc-card-price">{fmt(a.harga)}</div>
                <button className="acc-card-btn" disabled={d === 'terjual'} onClick={e => { e.stopPropagation(); openAccount(a.id); }}>{d === 'terjual' ? 'Terjual' : 'Lihat Detail'}</button>
              </div>
            </div>
          );
        })}
      </div>
      <Modal open={!!sel} onClose={() => closeAccount()} className="acc-detail-box" label={sel ? `Detail akun ${sel.nama}` : 'Detail akun'}>
        {sel && (
          <>
            {csv(sel.foto).length > 0 && <div className="acc-detail-gallery">{csv(sel.foto).map(f => <img key={f} src={f} alt="foto akun" onError={e => (e.currentTarget.style.display = 'none')} />)}</div>}
            <div className={`acc-status-pill acc-status-${st}`} style={{ position: 'static', fontSize: '0.8rem' }}>
              {st === 'terjual' ? 'Terjual' : st === 'reserved' ? (byOthers ? 'Direservasi pengguna lain' : 'Direservasi oleh Anda') : 'Tersedia'}
            </div>
            <div className="acc-detail-name">{sel.nama}</div>
            <div className="acc-detail-price">{fmt(sel.harga)}</div>
            <button className="btn-link" style={{ marginBottom: '0.75rem' }} onClick={() => void share(sel)}>Bagikan link akun ini</button>
            <DetailSection label="Level" value={`Level ${sel.level || '—'}`} cls="green-chip" />
            <DetailSection label="Gamepass" value={sel.gamepass} cls="gold-chip" />
            <DetailSection label="Buah Permanent" value={sel.permanent} cls="green-chip" />
            <DetailSection label="Fruit Inventory" value={sel.fruitInv} />
            <DetailSection label="Item / Aksesoris" value={sel.item} />
            <DetailSection label="Title / Gelar" value={sel.title} cls="gold-chip" />
            {sel.keterangan && <div className="acc-detail-section"><div className="acc-detail-label">Keterangan</div><div className="acc-detail-ket" style={{ whiteSpace: 'pre-line' }}>{sel.keterangan}</div></div>}
            <div className="safe-note">Setelah menekan tombol beli, akun ditahan atas nama Anda selama 15 menit. Lanjutkan hanya lewat WhatsApp resmi toko ({waDisplay()}) dan jangan bagikan kode 6 digit yang dikirim ke email Anda.</div>
            <div className="modal-btns">
              <button className="modal-btn modal-cancel" onClick={() => closeAccount()}>Tutup</button>
              {st !== 'terjual' && <button className="modal-btn modal-confirm" disabled={byOthers} onClick={() => buy(sel)}>{byOthers ? 'Sedang Direservasi' : 'Hubungi untuk Beli'}</button>}
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
