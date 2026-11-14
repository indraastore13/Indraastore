import { useEffect, useState } from 'react';
import './IntroSplash.css';

// Animasi pembuka website: beberapa slide otomatis, teks muncul huruf demi huruf (naik dari bawah
// dengan kurva easeOutCubic ala animasi Flutter), lalu tirai naik membuka website.
const SLIDES = [
  { kicker: 'Selamat datang di', title: 'Indraa Store', sub: 'Layanan joki dan jual beli akun Blox Fruits' },
  { kicker: 'Cara pesan', title: 'Pilih & Kirim', sub: 'Pilih layanan, kirim pesanan, lalu konfirmasi lewat WhatsApp' },
  { kicker: 'Siap mulai?', title: 'Yuk, Lihat Layanan', sub: 'Masuk atau daftar untuk memesan' },
];
const SLIDE_MS = 2000;    // lama tiap slide
const EXIT_MS = 380;      // fade-out slide sebelum pindah
const CURTAIN_MS = 850;   // lama tirai naik
const ONCE_PER_SESSION = false; // true = hanya tampil sekali per tab (tidak diulang saat refresh)
const SEEN_KEY = 'indraastore_intro_seen';

function shouldSkip(): boolean {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true; // hormati pengaturan "kurangi gerakan"
    if (ONCE_PER_SESSION && sessionStorage.getItem(SEEN_KEY)) return true;
  } catch { /* abaikan */ }
  return false;
}

function Title({ text }: { text: string }) {
  let n = 0;
  return (
    <h1 className="intro-title" aria-label={text}>
      {text.split(' ').map((word, w) => (
        <span className="intro-word" aria-hidden="true" key={w}>
          {[...word].map((ch, i) => <span className="intro-letter" style={{ ['--i' as string]: n++ }} key={i}>{ch}</span>)}
        </span>
      ))}
    </h1>
  );
}

export default function IntroSplash() {
  const [done, setDone] = useState(shouldSkip);
  const [index, setIndex] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const finish = () => {
    setLeaving(true);
    try { if (ONCE_PER_SESSION) sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* abaikan */ }
  };

  // jadwal slide: fade-out di akhir, lalu pindah slide / buka tirai
  useEffect(() => {
    if (done || leaving) return;
    const t1 = window.setTimeout(() => setExiting(true), SLIDE_MS - EXIT_MS);
    const t2 = window.setTimeout(() => {
      setExiting(false);
      if (index < SLIDES.length - 1) setIndex(index + 1); else finish();
    }, SLIDE_MS);
    return () => { window.clearTimeout(t1); window.clearTimeout(t2); };
  }, [index, done, leaving]);

  // setelah tirai terangkat, lepaskan dari halaman
  useEffect(() => {
    if (!leaving) return;
    const t = window.setTimeout(() => setDone(true), CURTAIN_MS + 60);
    return () => window.clearTimeout(t);
  }, [leaving]);

  // beri tahu bagian lain (animasi scroll, hitung naik) bahwa intro sudah selesai
  useEffect(() => { if (done) window.dispatchEvent(new Event('intro:done')); }, [done]);

  // kunci scroll selama animasi, Esc = lewati
  useEffect(() => {
    if (done) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') finish(); };
    window.addEventListener('keydown', onKey);
    return () => { document.documentElement.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [done]);

  if (done) return null;
  const s = SLIDES[index];

  return (
    <div className={`intro ${leaving ? 'intro-leaving' : ''}`} role="dialog" aria-label="Pembuka Indraa Store" style={{ ['--curtain' as string]: `${CURTAIN_MS}ms` }}>
      <div className="intro-glow intro-glow-a" aria-hidden="true" />
      <div className="intro-glow intro-glow-b" aria-hidden="true" />

      <button className="intro-skip" onClick={finish}>Lewati</button>

      <div className="intro-stage">
        <img className="intro-logo" src="/logo-icon.png" alt="" />
        <div className={`intro-slide ${exiting ? 'intro-out' : ''}`} key={index}>
          <div className="intro-kicker">{s.kicker}</div>
          <Title text={s.title} />
          <div className="intro-line" aria-hidden="true" />
          <p className="intro-sub">{s.sub}</p>
        </div>
      </div>

      <div className="intro-progress" aria-hidden="true">
        {SLIDES.map((_, i) => (
          <span className={`intro-seg ${i < index ? 'done' : ''} ${i === index ? 'active' : ''}`} key={i}>
            <span className="intro-seg-fill" style={i === index ? { animationDuration: `${SLIDE_MS}ms` } : undefined} />
          </span>
        ))}
      </div>
    </div>
  );
}
