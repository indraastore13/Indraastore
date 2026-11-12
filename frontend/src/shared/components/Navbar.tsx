import { useState } from 'react';
import { useApp } from '@/core/context';
import type { Page } from '@/core/types';

export default function Navbar({ cartCount, onLogout }: { cartCount: number; onLogout: () => void }) {
  const { user, isAdmin, settings, navigate } = useApp();
  const [open, setOpen] = useState(false);
  const go = (p: Page) => { setOpen(false); navigate(p); };
  const btn = (p: Page, label: string) => <button className="nav-btn" onClick={() => go(p)}>{label}</button>;

  return (
    <nav className={open ? 'drawer-active' : ''}>
      <div className="nav-logo" onClick={() => go('home')}>
        <img src="/logo.png" alt="Indraa Store" />
        <span className={`store-badge ${settings.storeOpen ? 'store-open' : 'store-closed'}`}>{settings.storeOpen ? 'BUKA' : 'TUTUP'}</span>
      </div>
      <button className={`nav-hamburger ${open ? 'active' : ''}`} aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? '✕' : '☰'}
      </button>
      <div className={`nav-links ${open ? 'open' : ''}`}>
        {btn('home', 'Beranda')}
        {btn('services', 'Pesan Joki / Buah')}
        {btn('accounts', 'Jual Beli Akun')}
        {btn('testimoni', 'Testimoni')}
        {user && btn('orders', 'Pesanan Saya')}
        {user && (
          <button className="nav-btn cart-badge" onClick={() => go('cart')}>
            Keranjang <span className="cart-count">{cartCount}</span>
          </button>
        )}
        {user ? <button className="nav-btn primary" onClick={() => { setOpen(false); onLogout(); }}>Keluar</button> : btn('auth', 'Masuk')}
        {isAdmin && btn('admin', 'Admin Panel')}
      </div>
    </nav>
  );
}
