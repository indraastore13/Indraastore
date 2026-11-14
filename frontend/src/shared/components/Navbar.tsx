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
  const go = (p: Page) => { setOpen(false); navigate(p); };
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
        {btn('help', 'Bantuan')}
        {user && btn('orders', 'Pesanan')}
        {user && (
          <button className="nav-btn cart-badge" onClick={() => go('cart')}>
            Keranjang <span key={bump} className={`cart-count${bump ? ' cart-bump' : ''}`}>{cartCount}</span>
          </button>
        )}
        {user && btn('profile', 'Profil')}
        {user ? <button className="nav-btn" onClick={() => { setOpen(false); onLogout(); }}>Keluar</button> : <button className="nav-btn primary" onClick={() => go('auth')}>Masuk</button>}
        {isAdmin && btn('admin', 'Admin')}
      </div>
    </nav>
  );
}
