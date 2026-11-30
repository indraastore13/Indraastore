import { request } from '@/core/api/http';

export interface AdminLog { id: string; adminId: string; admin: string; action: string; target: string; summary: string; createdAtMs: number; }
export interface LogsPage { logs: AdminLog[]; hasMore: boolean; page: number; perPage: number; keepDays: number; }

export const logsApi = {
  list: (page: number, type: string) => request<LogsPage>(`/admin/logs?page=${page}&perPage=50${type ? `&type=${type}` : ''}`),
};

// Nama aksi yang ditampilkan di panel Aktivitas. Kunci = kode `action` dari server (kelompok.aksi).
export const ACTION_LABEL: Record<string, string> = {
  'order.status': 'Ubah status pesanan', 'order.delete': 'Hapus pesanan',
  'account.create': 'Tambah akun', 'account.update': 'Ubah akun', 'account.delete': 'Hapus akun',
  'testimoni.create': 'Tambah testimoni', 'testimoni.update': 'Ubah testimoni', 'testimoni.delete': 'Hapus testimoni',
  'user.block': 'Blokir pengguna', 'user.unblock': 'Buka blokir pengguna', 'user.delete': 'Hapus pengguna',
  'settings.update': 'Ubah pengaturan toko',
  'service.create': 'Tambah layanan', 'service.update': 'Ubah layanan', 'service.delete': 'Hapus layanan',
  'promo.create': 'Tambah promo', 'promo.update': 'Ubah promo', 'promo.delete': 'Hapus promo',
  'ad.create': 'Tambah iklan', 'ad.update': 'Ubah iklan', 'ad.delete': 'Hapus iklan',
  'offer.review': 'Nilai pengajuan jual akun', 'offer.delete': 'Hapus pengajuan',
  'creds.view': 'Buka data akses akun',
};

// Filter kelompok: nilai dikirim ke server sebagai awalan aksi.
export const LOG_TYPES: [string, string][] = [
  ['', 'Semua aktivitas'], ['order', 'Pesanan'], ['user', 'Pengguna'], ['creds', 'Data akses akun'], ['account', 'Akun'],
  ['offer', 'Pengajuan'], ['service', 'Layanan'], ['settings', 'Pengaturan toko'], ['promo', 'Promo'], ['ad', 'Iklan'], ['testimoni', 'Testimoni'],
];
