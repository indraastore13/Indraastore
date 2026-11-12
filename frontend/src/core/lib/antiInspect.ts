// Pencegahan inspeksi sederhana (hanya desktop web, dimatikan dengan ?debug=1 atau di aplikasi native).
export function installAntiInspect(): () => void {
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (cap?.isNativePlatform?.()) return () => undefined;
  if (new URLSearchParams(location.search).get('debug') === '1' || window.innerWidth < 768) return () => undefined;

  const THRESHOLD = 160;
  const timer = window.setInterval(() => {
    if (window.outerWidth - window.innerWidth > THRESHOLD || window.outerHeight - window.innerHeight > THRESHOLD) location.reload();
  }, 1000);
  const onMenu = (e: Event) => e.preventDefault();
  const onKey = (e: KeyboardEvent) => {
    const k = e.key.toUpperCase();
    if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && ['I', 'J', 'C'].includes(k)) || (e.ctrlKey && k === 'U')) e.preventDefault();
  };
  document.addEventListener('contextmenu', onMenu);
  document.addEventListener('keydown', onKey);
  return () => { window.clearInterval(timer); document.removeEventListener('contextmenu', onMenu); document.removeEventListener('keydown', onKey); };
}
