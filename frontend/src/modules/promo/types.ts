export type PromoType = 'percent' | 'fixed';

export interface Promo {
  id: string; code: string; type: PromoType; value: number;
  maxDiscount: number; minTotal: number; quota: number; perUser: number;
  startsAt: number; expiresAt: number; active: boolean; featured: boolean; note: string;
  uses: number; saved: number; createdAtMs: number;
}

// Nilai 0 = tanpa batas (maxDiscount, minTotal, quota, perUser) / tanpa tanggal (startsAt, expiresAt).
export type PromoInput = Omit<Promo, 'id' | 'uses' | 'saved' | 'createdAtMs'>;

// Pratinjau potongan dari server untuk isi keranjang saat ini.
export interface PromoCheck { code: string; subtotal: number; discount: number; total: number; }

// Data promo yang aman untuk publik (banner beranda). Tanpa catatan internal, jumlah pemakaian, atau batas per pengguna.
export interface FeaturedPromo { code: string; type: PromoType; value: number; maxDiscount: number; minTotal: number; expiresAt: number; }
