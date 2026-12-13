import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { waUrl } from '@/core/lib/contact';
import { adsApi } from '@/modules/ads/api';
import type { PublicAd } from '@/modules/ads/types';
import Icon from '@/shared/components/Icons';
import '@/modules/ads/ads.css';

const AUTOPLAY_MS = 5000;
const RESUME_MS = 6000;
const reduceMotion = () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Ukuran satu langkah geser (lebar slide + jarak) dan indeks terjauh yang bisa dicapai.
function metrics(el: HTMLElement) {
  const first = el.firstElementChild as HTMLElement | null;
  const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
  const step = first ? first.offsetWidth + gap : 0;
  const max = el.scrollWidth - el.clientWidth;
  return { step, max, last: step > 0 ? Math.max(0, Math.round(max / step)) : 0 };
}

// Iklan slide di beranda. Dikelola admin di panel Iklan; bagian ini tidak tampil sama sekali bila belum ada iklan yang tayang
// atau data gagal dimuat. Geser dengan jari atau panah; berjalan sendiri dan berhenti saat disentuh atau diarahkan kursor.
export default function AdSlider() {
  const { navigate } = useApp();
  const { data } = usePoll(adsApi.list, { ads: [] as PublicAd[] }, [], 300000);
  const [broken, setBroken] = useState<string[]>([]); // gambar yang gagal dimuat disembunyikan
  const ads = data.ads.filter(a => !broken.includes(a.id));

  const trackRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const resumeTimer = useRef<number | undefined>(undefined);
  const raf = useRef(0);
  const [index, setIndex] = useState(0);
  const [pages, setPages] = useState(1);
  const [scrollable, setScrollable] = useState(false);

  const measure = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const m = metrics(el);
    const can = m.max > 2 && m.step > 0;
    setScrollable(can);
    setPages(can ? m.last + 1 : 1);
    setIndex(can ? Math.min(Math.round(el.scrollLeft / m.step), m.last) : 0);
  }, []);

  useEffect(() => {
    measure();
    const el = trackRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, ads.length]);

  const goTo = useCallback((i: number) => {
    const el = trackRef.current;
    if (!el) return;
    const { step } = metrics(el);
    el.scrollTo({ left: i * step, behavior: reduceMotion() ? 'auto' : 'smooth' });
  }, []);

  const go = useCallback((dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const { step, last } = metrics(el);
    if (step <= 0) return;
    let next = Math.round(el.scrollLeft / step) + dir;
    if (next > last) next = 0;
    if (next < 0) next = last;
    goTo(next);
  }, [goTo]);

  useEffect(() => {
    if (!scrollable || reduceMotion()) return;
    const t = window.setInterval(() => { if (!pausedRef.current && !document.hidden) go(1); }, AUTOPLAY_MS);
    return () => window.clearInterval(t);
  }, [scrollable, go]);
  useEffect(() => () => { window.clearTimeout(resumeTimer.current); cancelAnimationFrame(raf.current); }, []);

  const onScroll = () => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const el = trackRef.current;
      if (!el) return;
      const { step, last } = metrics(el);
      if (step > 0) setIndex(Math.min(Math.round(el.scrollLeft / step), last));
    });
  };
  const pause = () => { window.clearTimeout(resumeTimer.current); pausedRef.current = true; };
  const resume = (delay = 0) => { window.clearTimeout(resumeTimer.current); resumeTimer.current = window.setTimeout(() => { pausedRef.current = false; }, delay); };

  if (ads.length === 0) return null;

  const slide = (a: PublicAd) => {
    const body = (
      <>
        <img className="ad-img" src={a.image} alt={a.title} loading="lazy" decoding="async" draggable={false}
          onError={() => setBroken(b => (b.includes(a.id) ? b : [...b, a.id]))} />
        {a.title && <span className="ad-cap">{a.title}</span>}
      </>
    );
    const label = a.title || 'Iklan';
    if (a.target === 'wa') {
      const text = a.waText || `Halo Indraa Store, saya tertarik dengan iklan${a.title ? ` "${a.title}"` : ''}.`;
      return <a key={a.id} className="ad-slide ad-link" href={waUrl(text)} target="_blank" rel="noreferrer" aria-label={`${label} (buka WhatsApp)`}>{body}</a>;
    }
    if (a.target === 'page' && a.page) {
      const page = a.page;
      return <button key={a.id} type="button" className="ad-slide ad-link" aria-label={label} onClick={() => navigate(page)}>{body}</button>;
    }
    return <div key={a.id} className="ad-slide">{body}</div>;
  };

  return (
    <div className="ad-section" role="region" aria-roledescription="carousel" aria-label="Iklan dan promo">
      <div className="ad-wrap"
        onMouseEnter={pause} onMouseLeave={() => resume(0)}
        onFocus={pause} onBlur={() => resume(0)}
        onTouchStart={pause} onTouchEnd={() => resume(RESUME_MS)} onTouchCancel={() => resume(RESUME_MS)}>
        <div className="ad-track" ref={trackRef} data-count={Math.min(ads.length, 3)} onScroll={onScroll}
          tabIndex={0} onKeyDown={e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } }}>
          {ads.map(slide)}
        </div>
        {scrollable && (
          <>
            <button type="button" className="ad-nav prev" aria-label="Iklan sebelumnya" onClick={() => go(-1)}><Icon name="arrow" size={18} /></button>
            <button type="button" className="ad-nav next" aria-label="Iklan berikutnya" onClick={() => go(1)}><Icon name="arrow" size={18} /></button>
          </>
        )}
      </div>
      {scrollable && pages > 1 && (
        <div className="ad-dots">
          {Array.from({ length: pages }, (_, i) => (
            <button key={i} type="button" className={`ad-dot ${i === index ? 'on' : ''}`} aria-label={`Ke iklan ${i + 1}`} aria-current={i === index} onClick={() => goTo(i)} />
          ))}
        </div>
      )}
    </div>
  );
}
