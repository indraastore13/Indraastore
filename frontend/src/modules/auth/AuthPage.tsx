import { useState } from 'react';
import type { RegisterInput } from './types';

interface Props {
  onLogin: (email: string, pass: string) => Promise<void>;
  onRegister: (p: RegisterInput) => Promise<void>;
  onBack: () => void;
}


export default function AuthPage({ onLogin, onRegister, onBack }: Props) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ email: '', password: '', username: '', ingame: '' });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } finally { setBusy(false); } };

  return (
    <div className="auth-page">
      <div className="auth-page-inner">
        <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
          <button className="btn-secondary" onClick={onBack}>← Kembali ke Beranda</button>
        </div>
        <div className="auth-card">
          <div className="auth-logo"><img src="/logo.png" alt="Indraa Store" /></div>
          <div className="auth-subtitle">Platform Joki Blox Fruits Terpercaya</div>
          <div className="auth-tabs">
            <button className={`auth-tab ${tab === 'login' ? 'active' : ''}`} onClick={() => setTab('login')}>Masuk</button>
            <button className={`auth-tab ${tab === 'register' ? 'active' : ''}`} onClick={() => setTab('register')}>Daftar</button>
          </div>
          <div className="auth-form">
            {tab === 'register' && (
              <div className="form-group">
                <label className="form-label">Username</label>
                <input className="form-input" value={f.username} onChange={set('username')} placeholder="Masukkan username" />
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" value={f.email} onChange={set('email')} placeholder="email@contoh.com" />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" value={f.password} onChange={set('password')} placeholder="Masukkan password" />
            </div>
            {tab === 'register' && (
              <div className="form-group">
                <label className="form-label">Username Blox Fruits (in-game)</label>
                <input className="form-input" value={f.ingame} onChange={set('ingame')} placeholder="Username karakter Anda" />
              </div>
            )}
            <button className="form-submit" disabled={busy}
              onClick={() => run(() => tab === 'login'
                ? onLogin(f.email.trim(), f.password)
                : onRegister({ ...f, email: f.email.trim(), username: f.username.trim(), ingame: f.ingame.trim() }))}>
              {busy ? 'Memproses...' : tab === 'login' ? 'Masuk' : 'Daftar Sekarang'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
