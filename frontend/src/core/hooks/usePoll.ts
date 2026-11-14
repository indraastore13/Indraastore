import { useCallback, useEffect, useRef, useState } from 'react';

// Pengganti listener realtime: memuat ulang data secara berkala dan bisa dipicu manual.
export function usePoll<T>(fetcher: (() => Promise<T>) | null, initial: T, deps: unknown[], ms = 15000) {
  const [data, setData] = useState<T>(initial);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false); // true setelah pemuatan pertama selesai (berhasil atau gagal)
  const ref = useRef(fetcher);
  ref.current = fetcher;

  const reload = useCallback(async () => {
    if (!ref.current) return;
    setLoading(true);
    try { setData(await ref.current()); setError(null); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); setLoaded(true); }
  }, []);

  useEffect(() => {
    if (!fetcher) { setData(initial); return; }
    void reload();
    const t = window.setInterval(reload, ms);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, error, loading, loaded, reload };
}
