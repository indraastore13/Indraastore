import { useEffect, useState } from 'react';
import { appVersion, type AppVersion } from '@/core/native/appUpdate';

// Versi APK yang sedang berjalan; null di browser biasa (atau sebelum terbaca).
export function useAppVersion(): AppVersion | null {
  const [v, setV] = useState<AppVersion | null>(null);
  useEffect(() => { let alive = true; void appVersion().then(r => { if (alive) setV(r); }); return () => { alive = false; }; }, []);
  return v;
}
