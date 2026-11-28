import { useState } from 'react';
import type { LoginResult } from '@/app/hooks/useAuth';
import ForgotPasswordForm from './ForgotPasswordForm';
import VerifyEmailForm from './VerifyEmailForm';
import { TurnstileBox, turnstileWaiting, useTurnstile } from '@/shared/components/Turnstile';
import { clearPending, loadPending } from './pending';
import type { PendingVerification, RegisterInput } from './types';

interface Props {
  onLogin: (email: string, pass: string, captcha?: string) => Promise<LoginResult>;
  onRegister: (p: RegisterInput) => Promise<PendingVerification | null>;
  onVerify: (email: string, code: string, ticket: string) => Promise<boolean>;
  onResend: (email: string, ticket: string) => Promise<number | null>;
  onForgot: (email: string, captcha?: string) => Promise<number | null>;
  onReset: (email: string, code: string, password: string) => Promise<boolean>;
  onBack: () => void;
}

type View = 'login' | 'register' | 'verify' | 'forgot';

export default function AuthPage({ onLogin, onRegister, onVerify, onResend, onForgot, onReset, onBack }: Props) {
  const [pending, setPending] = useState<PendingVerification | null>(() => loadPending());
  const [view, setView] = useState<View>(() => (pending ? 'verify' : 'login'));
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ email: '', password: '', username: '', ingame: '' });
  const captcha = useTurnstile();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  // Token CAPTCHA hanya berlaku sekali: setelah setiap percobaan (berhasil atau gagal) diminta yang baru.
  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } finally { setBusy(false); captcha.reset(); } };

  const tab = view === 'register' ? 'register' : 'login';
  const showTabs = view === 'login' || view === 'register';

  const submitLogin = () => run(async () => {
    const r = await onLogin(f.email.trim(), f.password, captcha.token ?? undefined);
    if (r === 'unverified') setView('register'); // email belum diverifikasi: daftar ulang untuk mendapat kode baru
  });
  const submitRegister = () => run(async () => {
    const p = await onRegister({ ...f, email: f.email.trim(), username: f.username.trim(), ingame: f.ingame.trim(), captcha: captcha.token ?? undefined });
    if (p) { setPending(p); setView('verify'); }
  });
  const cancelVerify = () => { clearPending(); setPending(null); setView('register'); };

  return (
    <div className="auth-page">
      <div className="auth-page-inner">
        <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
          <button className="btn-link" onClick={onBack}>← Kembali</button>
        </div>
        <div className="auth-card">
          <div className="auth-logo"><img src="/logo-icon.png" alt="" /><span>Indraa Store</span></div>

          {showTabs && (
            <div className="auth-tabs">
              <button className={`auth-tab ${tab === 'login' ? 'active' : ''}`} onClick={() => setView('login')}>Masuk</button>
              <button className={`auth-tab ${tab === 'register' ? 'active' : ''}`} onClick={() => setView('register')}>Daftar</button>
            </div>
          )}

          {showTabs && (
            <div className="auth-form">
              {tab === 'register' && (
                <div className="form-group">
                  <label className="form-label">Username</label>
                  <input className="form-input" value={f.username} onChange={set('username')} placeholder="Username" />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={f.email} onChange={set('email')} placeholder="email@contoh.com" autoComplete="email" />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input className="form-input" type="password" value={f.password} onChange={set('password')} placeholder="Password" autoComplete={tab === 'login' ? 'current-password' : 'new-password'} />
              </div>
              {tab === 'register' && (
                <div className="form-group">
                  <label className="form-label">Username Blox Fruits (in-game)</label>
                  <input className="form-input" value={f.ingame} onChange={set('ingame')} placeholder="Username karakter" />
                </div>
              )}
              {tab === 'register' && <p className="auth-hint">Gunakan email aktif: kami mengirim kode verifikasi ke sana.</p>}
              <TurnstileBox ctl={captcha} />
              <button className="form-submit" disabled={busy || turnstileWaiting(captcha)} onClick={() => (tab === 'login' ? submitLogin() : submitRegister())}>
                {busy ? 'Memproses...' : turnstileWaiting(captcha) && !captcha.failed ? 'Memeriksa keamanan...' : tab === 'login' ? 'Masuk' : 'Daftar'}
              </button>
              {tab === 'login' && (
                <div className="auth-step-actions"><button className="btn-link" onClick={() => setView('forgot')}>Lupa password?</button></div>
              )}
            </div>
          )}

          {view === 'verify' && pending && (
            <VerifyEmailForm pending={pending} onVerify={onVerify} onResend={onResend} onCancel={cancelVerify} />
          )}

          {view === 'forgot' && (
            <ForgotPasswordForm
              initialEmail={f.email}
              onRequest={onForgot}
              onReset={onReset}
              onDone={email => { setF({ ...f, email, password: '' }); setView('login'); }}
              onBack={() => setView('login')}
            />
          )}
        </div>
      </div>
    </div>
  );
}
