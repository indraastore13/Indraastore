import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/core/context';
import type { Page } from '@/core/types';

export default function Navbar({ cartCount, onLogout }: { cartCount: number; onLogout: () => void }) {
  const { user, isAdmin, settings, navigate } = useApp();
  const [open, setOpen] = useState(false);
  // badge keranjang membal sekali saat jumlah bertambah
  const prevCount = useRef(cartCount);
  const [bump, setBump] = useState(0);
  useEffect(() => { if (cartCount > prevCount.current) setBump(b => b + 1); prevCount.current = cartCount; }, [cartCount]);
  // Menu akun (dropdown): tertutup otomatis saat klik di luar, tekan Esc, atau pindah halaman
  const [acc, setAcc] = useState(false);
  const accRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!acc) return;
    const onDown = (e: MouseEvent | TouchEvent) => { if (accRef.current && !accRef.current.contains(e.target as Node)) setAcc(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setAcc(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('touchstart', onDown); document.removeEventListener('keydown', onKey); };
  }, [acc]);
  const go = (p: Page) => { setOpen(false); setAcc(false); navigate(p); };
  const accLabel = isAdmin ? 'Admin' : (user?.username?.trim() || 'Profil');
  const btn = (p: Page, label: string) => <button className="nav-btn" onClick={() => go(p)}>{label}</button>;

  return (
    <nav className={open ? 'drawer-active' : ''}>
      <div className="nav-logo" onClick={() => go('home')}>
        <img src="/logo-icon.png" alt="" />
        <span className="nav-name">Indraa Store</span>
        <span className={`store-badge ${settings.storeOpen ? 'store-open' : 'store-closed'}`}>{settings.storeOpen ? 'Buka' : 'Tutup'}</span>
      </div>
      <button className={`nav-hamburger ${open ? 'active' : ''}`} aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Tutup' : 'Menu'}
      </button>
      <div className={`nav-links ${open ? 'open' : ''}`}>
        {btn('home', 'Beranda')}
        {btn('services', 'Layanan')}
        {btn('accounts', 'Akun')}
        {btn('testimoni', 'Testimoni')}
        {user && btn('orders', 'Pesanan')}
        {user && (
          <button className="nav-btn cart-badge" onClick={() => go('cart')}>
            Keranjang <span key={bump} className={`cart-count${bump ? ' cart-bump' : ''}`}>{cartCount}</span>
          </button>
        )}
        {user ? (
          <div className="nav-account" ref={accRef}>
            <button className={`nav-btn nav-account-btn${acc ? ' is-open' : ''}`} aria-haspopup="menu" aria-expanded={acc} onClick={() => setAcc(v => !v)}>
              <span className="nav-account-label">{accLabel}</span><span className="nav-caret" aria-hidden="true" />
            </button>
            <div className={`nav-menu${acc ? ' open' : ''}`} role="menu">
              {isAdmin && <button className="nav-menu-item" role="menuitem" onClick={() => go('admin')}>Panel Admin</button>}
              <button className="nav-menu-item" role="menuitem" onClick={() => go('profile')}>Profil</button>
              <div className="nav-menu-sep" />
              <button className="nav-menu-item danger" role="menuitem" onClick={() => { setOpen(false); setAcc(false); onLogout(); }}>Keluar</button>
            </div>
          </div>
        ) : <button className="nav-btn primary" onClick={() => go('auth')}>Masuk</button>}
      </div>
    </nav>
  );
}
