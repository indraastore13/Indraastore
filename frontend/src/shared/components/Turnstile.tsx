import { useCallback, useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import { TURNSTILE_SITE_KEY } from '@/core/config';

// CAPTCHA Cloudflare Turnstile. Aktif hanya bila TURNSTILE_SITE_KEY di config.ts terisi.
// Pemakaian:  const ts = useTurnstile();  ...  <TurnstileBox ctl={ts} />  ...  kirim ts.token, lalu ts.reset().
// Token hanya berlaku SEKALI, jadi panggil reset() setelah setiap percobaan kirim (berhasil atau gagal).

interface TurnstileApi {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
}
declare global { interface Window { turnstile?: TurnstileApi } }

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let scriptPromise: Promise<TurnstileApi> | null = null;

function loadScript(): Promise<TurnstileApi> {
  if (!scriptPromise) {
    scriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
      // Render eksplisit setelah skrip selesai dimuat tidak butuh turnstile.ready(); memanggilnya pada skrip
      // async/defer justru ditolak Turnstile ("Remove async/defer ... before using turnstile.ready()").
      const done = () => {
        const api = window.turnstile;
        if (api) resolve(api); else reject(new Error('turnstile'));
      };
      if (window.turnstile) { done(); return; }
      const s = document.createElement('script');
      s.src = SCRIPT_SRC;
      s.onload = done;
      s.onerror = () => { s.remove(); reject(new Error('turnstile')); };
      document.head.appendChild(s);
    });
    scriptPromise.catch(() => { scriptPromise = null; }); // gagal dimuat: percobaan berikutnya boleh mengulang
  }
  return scriptPromise;
}

export interface TurnstileCtl {
  enabled: boolean;
  token: string | null;
  failed: boolean;
  setToken: (t: string | null) => void;
  setFailed: (f: boolean) => void;
  widgetId: MutableRefObject<string | null>;
  reset: () => void;
}

export function useTurnstile(): TurnstileCtl {
  const [token, setToken] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const widgetId = useRef<string | null>(null);
  const reset = useCallback(() => {
    setToken(null);
    if (widgetId.current && window.turnstile) {
      try { window.turnstile.reset(widgetId.current); } catch { /* widget sudah dilepas */ }
    }
  }, []);

  // Jaring pengaman: bila token belum datang dalam 15 detik, anggap widget gagal. Tombol kirim dibuka lagi
  // (server yang memutuskan: tanpa CAPTCHA aktif di server permintaan lolos, dengan CAPTCHA aktif ditolak dengan pesan jelas),
  // jadi widget yang macet tidak pernah mengunci login.
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    if (token) { setFailed(false); return; }
    const t = setTimeout(() => setFailed(true), 15000);
    return () => clearTimeout(t);
  }, [token]);

  return { enabled: !!TURNSTILE_SITE_KEY, token, failed, setToken, setFailed, widgetId, reset };
}

// Tombol kirim menunggu token: true selama CAPTCHA aktif, token belum ada, dan widget belum dinyatakan gagal.
export const turnstileWaiting = (ctl: TurnstileCtl) => ctl.enabled && !ctl.token && !ctl.failed;

export function TurnstileBox({ ctl }: { ctl: TurnstileCtl }) {
  const host = useRef<HTMLDivElement>(null);
  const { enabled, setToken, setFailed, widgetId } = ctl;

  useEffect(() => {
    if (!enabled || !host.current) return;
    let dead = false;
    loadScript().then(api => {
      if (dead || !host.current) return;
      widgetId.current = api.render(host.current, {
        sitekey: TURNSTILE_SITE_KEY,
        appearance: 'interaction-only', // kotak hanya terlihat bila Cloudflare perlu interaksi pengguna
        language: 'id',
        callback: (t: string) => { setFailed(false); setToken(t); },
        'expired-callback': () => setToken(null),
        'timeout-callback': () => setToken(null),
        'error-callback': () => { setToken(null); setFailed(true); },
      });
    }).catch(() => { if (!dead) setFailed(true); });
    return () => {
      dead = true;
      if (widgetId.current && window.turnstile) {
        try { window.turnstile.remove(widgetId.current); } catch { /* sudah dilepas */ }
      }
      widgetId.current = null;
      setToken(null);
    };
  }, [enabled, setToken, setFailed, widgetId]);

  if (!enabled) return null;
  return (
    <>
      <div ref={host} className="captcha-box" />
      {ctl.failed && <p className="auth-hint">Verifikasi keamanan gagal dimuat. Periksa koneksi internet, muat ulang halaman, lalu coba lagi.</p>}
    </>
  );
}
