import { useState } from 'react';
import CodeInput from './CodeInput';
import { useCountdown } from './useCountdown';
import { TurnstileBox, turnstileWaiting, useTurnstile } from '@/shared/components/Turnstile';

interface Props {
  initialEmail: string;
  onRequest: (email: string, captcha?: string) => Promise<number | null>;
  onReset: (email: string, code: string, password: string) => Promise<boolean>;
  onDone: (email: string) => void;  // password sudah diganti -> kembali ke Masuk
  onBack: () => void;
}

// Lupa password: (1) masukkan email -> (2) masukkan kode dari email + password baru.
export default function ForgotPasswordForm({ initialEmail, onRequest, onReset, onDone, onBack }: Props) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [left, startCountdown] = useCountdown(0);
  const captcha = useTurnstile();

  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } finally { setBusy(false); } };

  // Setiap permintaan kode (termasuk "Kirim ulang") memakai token CAPTCHA baru, lalu token itu diganti.
  const request = () => run(async () => {
    try {
      const wait = await onRequest(email.trim(), captcha.token ?? undefined);
      if (wait !== null) { startCountdown(wait); setStep('code'); }
    } finally { captcha.reset(); }
  });
  const reset = () => run(async () => {
    if (await onReset(email.trim(), code, password)) onDone(email.trim());
  });

  if (step === 'email') {
    return (
      <div className="auth-form auth-step">
        <h2 className="auth-step-title">Lupa kata sandi</h2>
        <p className="auth-step-text">Masukkan email akun Anda. Kami mengirimkan kode 6 digit untuk mengatur ulang kata sandi.</p>
        <div className="form-group">
          <label className="form-label">Email</label>
          <input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="email@contoh.com" autoComplete="email" />
        </div>
        <TurnstileBox ctl={captcha} />
        <button className="form-submit" disabled={busy || !email.trim() || turnstileWaiting(captcha)} onClick={request}>
          {busy ? 'Memproses...' : turnstileWaiting(captcha) ? 'Memeriksa keamanan...' : 'Kirim kode'}
        </button>
        <div className="auth-step-actions"><button className="btn-link" disabled={busy} onClick={onBack}>← Kembali ke Masuk</button></div>
      </div>
    );
  }

  return (
    <div className="auth-form auth-step">
      <h2 className="auth-step-title">Atur kata sandi baru</h2>
      <p className="auth-step-text">Jika <strong>{email.trim()}</strong> terdaftar, kode 6 digit sudah dikirim ke sana (berlaku 10 menit, periksa folder Spam).</p>
      <div className="form-group">
        <label className="form-label">Kode dari email</label>
        <CodeInput value={code} onChange={setCode} autoFocus disabled={busy} />
      </div>
      <div className="form-group">
        <label className="form-label">Kata sandi baru</label>
        <input className="form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimal 8 karakter" autoComplete="new-password" />
      </div>
      <button className="form-submit" disabled={busy || code.length !== 6 || password.length < 8} onClick={reset}>{busy ? 'Memproses...' : 'Ganti kata sandi'}</button>
      <TurnstileBox ctl={captcha} />
      <div className="auth-step-actions">
        <button className="btn-link" disabled={busy || left > 0 || turnstileWaiting(captcha)} onClick={request}>{left > 0 ? `Kirim ulang kode (${left} dtk)` : 'Kirim ulang kode'}</button>
        <button className="btn-link" disabled={busy} onClick={() => { setStep('email'); setCode(''); }}>Ganti email</button>
      </div>
    </div>
  );
}
