// Versi aplikasi Android dan pengecekan update. Di browser biasa semua fungsi di sini tidak melakukan apa-apa.
// Alur: aplikasi membaca versionName dari APK-nya sendiri -> bertanya ke server (/ib/app/version?v=...) -> server membalas
// putusan (update / force) berdasarkan rilis terbaru di GitHub yang disimpan PocketBase. Tidak ada perbandingan versi di sini.
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { request } from '@/core/api/http';
import { SITE_URL } from '@/core/config';
import { isNative } from './push';

export interface AppVersion { version: string; build: string }
export interface UpdateInfo { latest: string; url: string; notes: string; published: string; size?: number; sha256?: string; update: boolean; force: boolean }

let cached: Promise<AppVersion | null> | null = null;
// versionName dan versionCode dari APK yang terpasang (null di browser biasa).
export function appVersion(): Promise<AppVersion | null> {
  if (!cached) cached = isNative() ? App.getInfo().then(i => ({ version: i.version, build: i.build })).catch(() => null) : Promise.resolve(null);
  return cached;
}

// null = tidak bisa memeriksa (bukan aplikasi, tidak ada jaringan, server menolak). Jangan dianggap "sudah terbaru".
export async function checkUpdate(): Promise<UpdateInfo | null> {
  const v = await appVersion();
  if (!v) return null;
  try {
    const r = await request<UpdateInfo>(`/app/version?v=${encodeURIComponent(v.version)}`);
    return r && typeof r === 'object' && typeof r.update === 'boolean' ? r : null;
  } catch { return null; }
}

// Rilis terbaru dari GitHub (lewat server) untuk halaman /aplikasi di website. null = belum ada rilis atau tidak terjangkau.
export async function latestRelease(): Promise<UpdateInfo | null> {
  try {
    const r = await request<UpdateInfo>('/app/version');
    return r && typeof r === 'object' && typeof r.latest === 'string' && r.latest ? r : null;
  } catch { return null; }
}

// Buka tautan unduhan di browser HP (Custom Tab menangani unduhan APK). Bila rilis GitHub belum punya file APK, buka halaman /aplikasi di website.
export async function openUpdate(url: string): Promise<void> {
  const target = /^https:\/\//.test(url) ? url : `${SITE_URL}/aplikasi`;
  try { await Browser.open({ url: target }); } catch { window.open(target, '_blank'); }
}

// Penghubung kecil supaya tombol "Cek pembaruan" di Profil bisa memunculkan dialog yang dipasang di App.
const bus = new EventTarget();
export const announceUpdate = (i: UpdateInfo): void => { bus.dispatchEvent(new CustomEvent('update', { detail: i })); };
export function onAnnounce(cb: (i: UpdateInfo) => void): () => void {
  const h = (e: Event) => cb((e as CustomEvent<UpdateInfo>).detail);
  bus.addEventListener('update', h);
  return () => bus.removeEventListener('update', h);
}
