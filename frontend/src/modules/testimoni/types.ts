export interface Testimoni {
  id: string; nama: string; uid?: string; layanan: string; rating: number | string; foto: string; pesan: string;
  verified?: boolean; // true bila penulis punya pesanan berstatus selesai (dihitung server)
  createdAtMs: number;
}
export type TestimoniInput = Pick<Testimoni, 'nama' | 'layanan' | 'rating' | 'foto' | 'pesan'>;
