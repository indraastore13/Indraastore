import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/core/context';
import { useAppVersion } from '@/core/hooks/useAppVersion';
import type { Page } from '@/core/types';
import NavLink from './NavLink';
import './navAnim.css';

// Animasi teks navbar cukup sekali per muat halaman.
let played = false;

// Teks yang naik dari balik garis; i = urutan munculnya.
const roll = (text: string, i: number) => <span className="nav-roll" style={{ ['--i' as string]: i }}><span>{text}</span></span>;

export default function Navbar({ cartCount, onLogout }: { cartCount: number; onLogout: () => void }) {
  const { user, isAdmin, settings, navigate } = useApp();
  const [open, setOpen] = useState(false);
  const ver = useAppVersion(); // null di browser biasa, jadi label hanya muncul di dalam aplikasi
  // Tunggu animasi pembuka selesai, baru teks navbar muncul.
  const [anim, setAnim] = useState<'wait' | 'play' | 'done'>(played ? 'done' : 'wait');
  useEffect(() => {
    if (played) return;
    const start = () => { played = true; setAnim('play'); };
    if (!document.querySelector('.intro')) { start(); return; }
    window.addEventListener('intro:done', start, { once: true });
    return () => window.removeEventListener('intro:done', start);
  }, []);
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
  const closeMenus = () => { setOpen(false); setAcc(false); };
  const link = (p: Page, label: string, i: number) => <NavLink page={p} className="nav-btn" onNavigate={closeMenus}>{roll(label, i)}</NavLink>;

  return (
    <nav className={`nav-anim-${anim}${open ? ' drawer-active' : ''}`}>
      <NavLink page="home" className="nav-logo" onNavigate={closeMenus}>
        <img src="/logo-icon.png" alt="" />
        <span className="nav-name" aria-label="Indraa Store">
          {[...'Indraa Store'].map((ch, i) => <span key={i} aria-hidden="true" style={{ ['--i' as string]: i }}>{ch === ' ' ? '\u00a0' : ch}</span>)}
        </span>
        <span className={`store-badge ${settings.storeOpen ? 'store-open' : 'store-closed'}`}>{settings.storeOpen ? 'Buka' : 'Tutup'}</span>
      </NavLink>
      <button className={`nav-hamburger ${open ? 'active' : ''}`} aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Tutup' : 'Menu'}
      </button>
      <div className={`nav-links ${open ? 'open' : ''}`}>
        {link('home', 'Beranda', 0)}
        {link('services', 'Layanan', 1)}
        {link('accounts', 'Akun', 2)}
        {link('testimoni', 'Testimoni', 3)}
        {user && link('orders', 'Pesanan', 4)}
        {user && (
          <NavLink page="cart" className="nav-btn cart-badge" onNavigate={closeMenus}>
            {roll('Keranjang', 5)} <span key={bump} className={`cart-count${bump ? ' cart-bump' : ''}`}>{cartCount}</span>
          </NavLink>
        )}
        {user ? (
          <div className="nav-account" ref={accRef}>
            <button className={`nav-btn nav-account-btn${acc ? ' is-open' : ''}`} aria-haspopup="menu" aria-expanded={acc} onClick={() => setAcc(v => !v)}>
              <span className="nav-account-label">{roll(accLabel, 6)}</span><span className="nav-caret" aria-hidden="true" />
            </button>
            <div className={`nav-menu${acc ? ' open' : ''}`} role="menu">
              {isAdmin && <button className="nav-menu-item" role="menuitem" onClick={() => go('admin')}>Panel Admin</button>}
              <button className="nav-menu-item" role="menuitem" onClick={() => go('profile')}>Profil</button>
              <div className="nav-menu-sep" />
              <button className="nav-menu-item danger" role="menuitem" onClick={() => { closeMenus(); onLogout(); }}>Keluar</button>
            </div>
          </div>
        ) : <NavLink page="auth" className="nav-btn primary" onNavigate={closeMenus}>{roll('Masuk', 4)}</NavLink>}
        {ver && (
          <div className="nav-version" aria-label={`Versi aplikasi ${ver.version}`}>
            <span className="nav-version-dot" aria-hidden="true" />
            <span className="nav-version-name">Indraa Store</span>
            <span className="nav-version-num">Versi {ver.version}</span>
          </div>
        )}
      </div>
    </nav>
  );
}
