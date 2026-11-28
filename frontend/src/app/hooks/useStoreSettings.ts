import { useCallback, useMemo } from 'react';
import { usePoll } from '@/core/hooks/usePoll';
import { SERVICES } from '@/modules/services/data/services';
import { servicesApi } from '@/modules/services/api';
import type { Service } from '@/modules/services/types';
import { settingsApi } from '@/modules/store/api';
import type { Settings } from '@/modules/store/types';

const DEFAULT_SETTINGS: Settings = { storeOpen: true, prices: {}, fruitStock: {} };
const CACHE_KEY = 'indraa.services.v1';

// Salinan terakhir daftar layanan dari server, supaya kunjungan berikutnya langsung menampilkan daftar yang benar
// (termasuk layanan yang disembunyikan admin) tanpa menunggu jaringan.
const readCache = (): Service[] | null => {
  try {
    const v = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    return Array.isArray(v) && v.length > 0 ? (v as Service[]) : null;
  } catch { return null; }
};
const fetchServices = async (): Promise<Service[] | null> => {
  const list = await servicesApi.list();
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(list)); } catch { /* penyimpanan penuh/dimatikan: abaikan */ }
  return list;
};

// Pengaturan toko (buka/tutup, stok) dan daftar layanan dimuat berkala dari server.
// services.ts hanya dipakai sebagai cadangan sebelum data pertama tiba (atau bila server tidak terjangkau).
export function useStoreSettings() {
  const { data: settings, reload } = usePoll(settingsApi.get, DEFAULT_SETTINGS, [], 30000);
  const { data: remote, reload: reloadList } = usePoll<Service[] | null>(fetchServices, readCache(), [], 30000);
  const reloadSettings = useCallback(async () => { await Promise.all([reload(), reloadList()]); }, [reload, reloadList]);

  const services: Service[] = useMemo(() => (remote ?? SERVICES).map(s => {
    const key = String(s.id);
    const next: Service = { ...s };
    // Harga dari server sudah final. Override harga lama hanya berlaku untuk daftar cadangan.
    if (!remote && settings.prices?.[key] !== undefined) next.price = settings.prices[key];
    if (s.category === 'fruit' && settings.fruitStock?.[key] !== undefined) next.badge = settings.fruitStock[key] > 0 ? 'Ready Stok' : 'Stok Habis';
    return next;
  }), [remote, settings]);

  return { settings, services, reloadSettings };
}
