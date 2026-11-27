// Semua layanan boleh dipesan lebih dari 1x dalam satu baris pesanan, kecuali kategori di NO_QTY_CATEGORIES (saat ini kosong).
// Akun yang dijual tidak lewat daftar layanan ini, jadi tetap satu per pesanan.
// HARUS sama dengan QTY_MAX dan NO_QTY_CATEGORIES di backend/pb_hooks/promo.js: server yang menentukan, ini hanya untuk tampilan.
export const QTY_MAX = 99;
const NO_QTY_CATEGORIES: readonly string[] = [];

export const allowsQty = (category: string): boolean => !NO_QTY_CATEGORIES.includes(category);
