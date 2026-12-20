import { useEffect, useSyncExternalStore } from 'react';

// Dialog prioritas (pembaruan aplikasi, izin notifikasi) harus berada di atas semua popup lain, termasuk iklan mengambang.
// Selama ada dialog prioritas yang terbuka, popup biasa disembunyikan dan muncul kembali setelah dialog itu ditutup.
let active = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());

export const priorityDialogOpen = (): boolean => active > 0;

// Dipanggil oleh dialog prioritas: menandai dirinya terbuka selama `open` bernilai true.
export function usePriorityDialog(open: boolean): void {
  useEffect(() => {
    if (!open) return;
    active++; emit();
    return () => { active--; emit(); };
  }, [open]);
}

// Dipakai popup biasa untuk mengetahui apakah harus mengalah.
export function usePriorityDialogOpen(): boolean {
  return useSyncExternalStore(cb => { subs.add(cb); return () => { subs.delete(cb); }; }, priorityDialogOpen, priorityDialogOpen);
}
