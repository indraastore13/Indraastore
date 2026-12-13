import { useState } from 'react';
import CodeInput from './CodeInput';
import { useCountdown } from './useCountdown';
import type { PendingVerification } from './types';

interface Props {
  pending: PendingVerification;
  onVerify: (email: string, code: string, ticket: string) => Promise<boolean>;
  onResend: (email: string, ticket: string) => Promise<number | null>;
  onCancel: () => void; // batal / daftar ulang dengan data lain
}

// Langkah 2 pendaftaran: masukkan kode 6 digit yang dikirim ke email.
export default function VerifyEmailForm({ pending, onVerify, onResend, onCancel }: Props) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [left, startCountdown] = useCountdown(pending.wait);

  const submit = async () => { setBusy(true); try { await onVerify(pending.email, code, pending.ticket); } finally { setBusy(false); } };
  const resend = async () => {
    setBusy(true);
    try { const wait = await onResend(pending.email, pending.ticket); if (wait !== null) startCountdown(wait); } finally { setBusy(false); }
  };

  return (
    <div className="auth-form auth-step">
      <h2 className="auth-step-title">Verifikasi email</h2>
      <p className="auth-step-text">Kami mengirim kode 6 digit ke <strong>{pending.email}</strong>. Kode berlaku 10 menit. Periksa juga folder Spam.</p>
      <div className="form-group">
        <label className="form-label">Kode verifikasi</label>
        <CodeInput value={code} onChange={setCode} autoFocus disabled={busy} />
      </div>
      <button className="form-submit" disabled={busy || code.length !== 6} onClick={submit}>{busy ? 'Memproses...' : 'Verifikasi'}</button>
      <div className="auth-step-actions">
        <button className="btn-link" disabled={busy || left > 0} onClick={resend}>{left > 0 ? `Kirim ulang kode (${left} dtk)` : 'Kirim ulang kode'}</button>
        <button className="btn-link" disabled={busy} onClick={onCancel}>Ganti email / daftar ulang</button>
      </div>
    </div>
  );
}
