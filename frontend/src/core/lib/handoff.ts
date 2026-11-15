// Pesan satu kali antar halaman tanpa menyentuh URL: diisi di satu halaman, lalu diambil (dan dihapus) oleh halaman tujuan.
let reviewDraft: string | null = null;
export const setReviewDraft = (layanan: string) => { reviewDraft = layanan; };
export const takeReviewDraft = (): string | null => { const v = reviewDraft; reviewDraft = null; return v; };
