import { useEffect, useRef, useState } from 'react';

// Angka menghitung naik dari nilai sebelumnya ke target (easeOutCubic). Menunggu intro pembuka selesai.
// Tanpa animasi bila pengguna memilih "kurangi gerakan". null = data belum ada.
export function useCountUp(target: number | null, ms = 1100): number | null {
  const [value, setValue] = useState<number | null>(null);
  const last = useRef(0);

  useEffect(() => {
    if (target === null) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || target === last.current) {
      last.current = target; setValue(target); return;
    }
    const from = last.current;
    let raf = 0;
    const step = (t0: number) => (now: number) => {
      const p = Math.min((now - t0) / ms, 1);
      const v = Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3)));
      last.current = v; setValue(v);
      if (p < 1) raf = requestAnimationFrame(step(t0));
    };
    const begin = () => { raf = requestAnimationFrame(now => step(now)(now)); };
    setValue(from);
    if (document.querySelector('.intro')) window.addEventListener('intro:done', begin, { once: true });
    else begin();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('intro:done', begin); };
  }, [target, ms]);

  return value;
}
