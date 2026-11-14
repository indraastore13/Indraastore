import { useCallback, useEffect, useState } from 'react';

// Hitung mundur detik (untuk jeda "kirim ulang kode"). start(n) memulai ulang dari n detik.
export function useCountdown(initial = 0): [number, (seconds: number) => void] {
  const [left, setLeft] = useState(initial);
  useEffect(() => {
    if (left <= 0) return;
    const t = window.setTimeout(() => setLeft(l => l - 1), 1000);
    return () => window.clearTimeout(t);
  }, [left]);
  const start = useCallback((s: number) => setLeft(Math.max(0, Math.ceil(s))), []);
  return [left, start];
}
