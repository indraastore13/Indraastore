import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '@/core/context';
import { usePoll } from '@/core/hooks/usePoll';
import { usePriorityDialogOpen } from '@/core/lib/priorityDialog';
import { waUrl } from '@/core/lib/contact';
import { adsApi } from '@/modules/ads/api';
import type { PublicAd } from '@/modules/ads/types';
import Modal from '@/shared/components/Modal';
import Icon from '@/shared/components/Icons';
import '@/modules/ads/adPopup.css';

const AUTOPLAY_MS = 5000;
const reduceMotion = () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Diingat selama halaman belum di-refresh, supaya popup tidak muncul lagi setiap kembali ke Beranda.
let dismissed = false;

// Iklan mengambang (popup) di beranda. Dikelola admin di panel Iklan; tidak tampil bila belum ada iklan yang tayang.
// Pindah dengan tombol < >, panah keyboard, atau geser jari. Iklan slide di halaman (AdSlider) tetap tampil.
export default function AdPopup() {
  const { navigate } = useApp();
  const { data } = usePoll(adsApi.list, { ads: [] as PublicAd[] }, [], 300000);
  const [broken, setBroken] = useState<string[]>([]); // gambar yang gagal dimuat disembunyikan
  const ads = data.ads.filter(a => !broken.includes(a.id));

  const [open, setOpen] = useState(false);
  const blocked = usePriorityDialogOpen(); // dialog pembaruan / izin notifikasi tampil: iklan mengalah dan muncul lagi setelahnya
  const shown = open && !blocked;
  // Popup muncul setelah animasi pembuka dan teks navbar selesai.
  useEffect(() => {
    if (dismissed) return;
    let t: number | undefined;
    const show = () => { t = window.setTimeout(() => setOpen(true), 1600); };
    if (document.querySelector('.intro')) window.addEventListener('intro:done', show, { once: true });
    else show();
    return () => { window.removeEventListener('intro:done', show); window.clearTimeout(t); };
  }, []);
  const [index, setIndex] = useState(0);
  const pausedRef = useRef(false);
  const touchX = useRef<number | null>(null);

  const count = ads.length;
  const current = count ? index % count : 0;
  const go = (dir: 1 | -1) => setIndex((current + dir + count) % count);
  const close = () => { dismissed = true; pausedRef.current = false; setOpen(false); };

  // Ganti otomatis; hitungan diulang setiap kali slide berpindah.
  useEffect(() => {
    if (!shown || count < 2 || reduceMotion()) return;
    const t = window.setInterval(() => { if (!pausedRef.current && !document.hidden) setIndex((current + 1) % count); }, AUTOPLAY_MS);
    return () => window.clearInterval(t);
  }, [shown, count, current]);

  useEffect(() => {
    if (!shown || count < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setIndex(i => (i + 1) % count);
      if (e.key === 'ArrowLeft') setIndex(i => (i - 1 + count) % count);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [shown, count]);

  if (count === 0) return null;
  const a = ads[current];

  const slide = () => {
    const body = (
      <>
        <img className="adp-img" src={a.image} alt={a.title} draggable={false}
          onError={() => setBroken(b => (b.includes(a.id) ? b : [...b, a.id]))} />
        {a.title && <span className="adp-cap">{a.title}</span>}
      </>
    );
    const label = a.title || 'Iklan';
    if (a.target === 'wa') {
      const text = a.waText || `Halo Indraa Store, saya tertarik dengan iklan${a.title ? ` "${a.title}"` : ''}.`;
      return <a key={a.id} className="adp-slide adp-link" href={waUrl(text)} target="_blank" rel="noreferrer" aria-label={`${label} (buka WhatsApp)`}>{body}</a>;
    }
    if (a.target === 'page' && a.page) {
      const page = a.page;
      return <button key={a.id} type="button" className="adp-slide adp-link" aria-label={label} onClick={() => { close(); navigate(page); }}>{body}</button>;
    }
    return <div key={a.id} className="adp-slide">{body}</div>;
  };

  // Portal ke <body> agar posisi "fixed" tidak terpengaruh animasi halaman.
  return createPortal(
    <Modal open={shown} onClose={close} className="ad-popup" label="Iklan dan promo">
        <div className="adp-wrap"
          onMouseEnter={() => { pausedRef.current = true; }} onMouseLeave={() => { pausedRef.current = false; }}
          onTouchStart={e => { pausedRef.current = true; touchX.current = e.touches[0].clientX; }}
          onTouchEnd={e => {
            pausedRef.current = false;
            const dx = touchX.current === null ? 0 : e.changedTouches[0].clientX - touchX.current;
            if (count > 1 && Math.abs(dx) > 50) { e.preventDefault(); go(dx < 0 ? 1 : -1); }
          }}>
          {slide()}
          <button type="button" className="adp-close" aria-label="Tutup iklan" onClick={close}>&times;</button>
          {count > 1 && (
            <>
              <button type="button" className="adp-nav prev" aria-label="Iklan sebelumnya" onClick={() => go(-1)}><Icon name="arrow" size={20} /></button>
              <button type="button" className="adp-nav next" aria-label="Iklan berikutnya" onClick={() => go(1)}><Icon name="arrow" size={20} /></button>
            </>
          )}
        </div>
        {count > 1 && (
          <div className="adp-dots">
            {ads.map((ad, i) => (
              <button key={ad.id} type="button" className={`adp-dot ${i === current ? 'on' : ''}`} aria-label={`Ke iklan ${i + 1}`} aria-current={i === current} onClick={() => setIndex(i)} />
            ))}
          </div>
        )}
    </Modal>,
    document.body,
  );
}
