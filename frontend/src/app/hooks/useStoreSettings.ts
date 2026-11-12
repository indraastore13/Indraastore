import { useCallback, useMemo } from 'react';
import { usePoll } from '@/core/hooks/usePoll';
import { SERVICES } from '@/modules/services/data/services';
import type { Service } from '@/modules/services/types';
import { settingsApi } from '@/modules/store/api';
import type { Settings } from '@/modules/store/types';

const DEFAULT_SETTINGS: Settings = { storeOpen: true, prices: {}, fruitStock: {} };

// Pengaturan toko (buka/tutup, harga, stok) dimuat berkala dari server dan diterapkan ke daftar layanan.
export function useStoreSettings() {
  const { data: settings, reload } = usePoll(settingsApi.get, DEFAULT_SETTINGS, [], 30000);
  const reloadSettings = useCallback(async () => { await reload(); }, [reload]);

  const services: Service[] = useMemo(() => SERVICES.map(s => {
    const key = String(s.id);
    const next: Service = { ...s };
    if (settings.prices?.[key] !== undefined) next.price = settings.prices[key];
    if (s.category === 'fruit' && settings.fruitStock?.[key] !== undefined) next.badge = settings.fruitStock[key] > 0 ? 'Ready Stok' : 'Stok Habis';
    return next;
  }), [settings]);

  return { settings, services, reloadSettings };
}
