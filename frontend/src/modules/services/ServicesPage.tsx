import { useMemo, useState } from 'react';
import { useApp } from '@/core/context';
import './services2.css';
import ServiceCard from './components/ServiceCard';
import { SUB_CATS, subLabel } from './data/categories';

export default function ServicesPage({ onAdd }: { onAdd: (id: number) => void }) {
  const { services, settings } = useApp();
  const [main, setMain] = useState<'joki' | 'fruit'>('joki');
  const [sub, setSub] = useState('all');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sort, setSort] = useState<'default' | 'asc' | 'desc'>('default');
  const [onlyAvail, setOnlyAvail] = useState(false);
  const open = settings.storeOpen;

  // Chip: kategori bawaan yang punya layanan, ditambah kategori baru buatan admin. Kategori kosong tidak ditampilkan.
  const chips = useMemo(() => {
    const present = new Set(services.filter(s => (main === 'fruit') === (s.category === 'fruit')).map(s => s.sub));
    const known = SUB_CATS[main].filter(c => c.key === 'all' || present.has(c.key));
    const knownKeys = new Set(SUB_CATS[main].map(c => c.key));
    const extra = [...present].filter(k => !knownKeys.has(k)).sort().map(k => ({ key: k, label: subLabel(k) }));
    return [...known, ...extra];
  }, [services, main]);
  const activeSub = chips.some(c => c.key === sub) ? sub : 'all';

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const f = services.filter(s =>
      (main === 'fruit' ? s.category === 'fruit' : s.category !== 'fruit') &&
      (activeSub === 'all' || s.sub === activeSub) &&
      (!onlyAvail || s.badge !== 'Stok Habis') &&
      (!q || [s.name, s.badge, s.tag].some(t => (t || '').toLowerCase().includes(q))));
    if (sort === 'asc') return [...f].sort((a, b) => a.price - b.price);
    if (sort === 'desc') return [...f].sort((a, b) => b.price - a.price);
    return f;
  }, [services, main, activeSub, query, sort, onlyAvail]);

  return (
    <div className="orders-page">
      <div className="page-title">Layanan</div>
      <div className="page-subtitle">{open ? 'Pilih layanan lalu tambahkan ke keranjang.' : 'Toko sedang tutup.'}</div>
      <div className="svc-main-tabs">
        {(['joki', 'fruit'] as const).map(m => (
          <button key={m} className={`svc-main-tab ${main === m ? 'active' : ''}`} onClick={() => { setMain(m); setSub('all'); }}>
            {m === 'joki' ? 'Joki' : 'Buah'}
          </button>
        ))}
      </div>
      <div className="svc-search-wrap" style={{ marginBottom: '0.85rem' }}>
        <div className={`modern-search${query || searchOpen ? ' open' : ''}`}>
          <button type="button" className="modern-search-btn" aria-label="Cari layanan" onClick={() => setSearchOpen(o => !o)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          </button>
          <input className="form-input modern-search-input" type="text" placeholder="Cari layanan" value={query}
            onChange={e => setQuery(e.target.value)} onBlur={() => !query && setSearchOpen(false)} />
        </div>
      </div>
      <div className="svc-chips">
        {chips.map(c => <button key={c.key} className={`svc-chip ${activeSub === c.key ? 'active' : ''}`} onClick={() => setSub(c.key)}>{c.label}</button>)}
      </div>
      <div className="svc-tools">
        <button type="button" className={`filter-btn ${onlyAvail ? 'active' : ''}`} aria-pressed={onlyAvail} onClick={() => setOnlyAvail(v => !v)}>Tersedia saja</button>
        <select className="form-input svc-sort" aria-label="Urutkan layanan" value={sort} onChange={e => setSort(e.target.value as typeof sort)}>
          <option value="default">Urutan awal</option>
          <option value="asc">Harga terendah</option>
          <option value="desc">Harga tertinggi</option>
        </select>
      </div>
      <div className="svc-cards-grid">
        {list.length === 0 && <div className="empty-state"><p>{query ? `Tidak ada layanan cocok dengan "${query}"` : 'Tidak ada layanan di kategori ini'}</p></div>}
        {list.map(s => <ServiceCard key={s.id} s={s} isFruit={main === 'fruit'} storeOpen={open} onAdd={onAdd} />)}
      </div>
    </div>
  );
}
