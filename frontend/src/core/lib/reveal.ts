// Animasi muncul saat scroll. Elemen yang cocok dengan SELECTOR diberi kelas "rv" (tersembunyi) lalu
// "rv-in" (animasi masuk) saat terlihat di layar. Urutan antar saudara diberi jeda kecil (stagger).
// Bila pengguna memilih "kurangi gerakan" (mis. efek animasi Windows dimatikan), CSS hanya memudarkan (tanpa geser).
// Animasi menunggu intro pembuka selesai. Judul dan kartu di beranda ikut muncul perlahan (di bawah .home).
const SELECTOR = '.how-item, .stat-item, .svc-card, .acc-card, .testi-card, .order-card, .home .section-title, .home .section-sub, .home .trust-fact, .home .trust-item, .home .trust-more, .home .feat-card';
const STAGGER_MS = 60;
const MAX_STEPS = 8;

export function installReveal(): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => {};
  const introActive = () => !!document.querySelector('.intro');
  const pending = new Set<Element>();
  const seen = new WeakSet<Element>();

  const io = new IntersectionObserver(entries => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      if (introActive()) { pending.add(en.target); continue; }
      en.target.classList.add('rv-in');
      io.unobserve(en.target);
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -4% 0px' });

  const scan = () => {
    document.querySelectorAll<HTMLElement>(SELECTOR).forEach(el => {
      if (seen.has(el)) return;
      seen.add(el);
      const sibs = Array.from(el.parentElement?.children ?? []).filter(c => c.matches(SELECTOR));
      el.style.setProperty('--rv-d', `${Math.min(sibs.indexOf(el), MAX_STEPS) * STAGGER_MS}ms`);
      el.classList.add('rv');
      io.observe(el);
    });
  };

  let raf = 0;
  const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; scan(); }); };
  const mo = new MutationObserver(schedule);
  mo.observe(document.getElementById('root') ?? document.body, { childList: true, subtree: true });

  const onIntroDone = () => { pending.forEach(el => { io.unobserve(el); io.observe(el); }); pending.clear(); };
  window.addEventListener('intro:done', onIntroDone);
  scan();

  return () => { mo.disconnect(); io.disconnect(); cancelAnimationFrame(raf); window.removeEventListener('intro:done', onIntroDone); };
}
