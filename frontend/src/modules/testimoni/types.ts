export interface Testimoni {
  id: string; nama: string; uid?: string; layanan: string; rating: number | string; foto: string; pesan: string;
  createdAtMs: number;
}
export type TestimoniInput = Pick<Testimoni, 'nama' | 'layanan' | 'rating' | 'foto' | 'pesan'>;
