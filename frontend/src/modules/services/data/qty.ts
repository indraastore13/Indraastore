// Layanan yang boleh dipesan lebih dari 1x dalam satu baris pesanan.
// HARUS sama dengan QTY_MAX dan QTY_CATEGORIES di backend/pb_hooks/promo.js: server yang menentukan, ini hanya untuk tampilan.
export const QTY_MAX = 99;
const QTY_CATEGORIES: readonly string[] = ['raid', 'bossraid', 'material', 'currency', 'mastery'];

export const allowsQty = (category: string): boolean => QTY_CATEGORIES.includes(category);
