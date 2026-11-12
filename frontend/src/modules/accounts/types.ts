export type AccStatus = 'tersedia' | 'terjual' | 'reserved';
export interface Account {
  id: string; nama: string; level: number; harga: number; status: AccStatus; gamepass: string; permanent: string;
  fruitInv: string; item: string; title: string; keterangan: string; foto: string;
  createdAtMs?: number; reservedBy?: string | null; reservedAt?: number | null;
}
export type AccountInput = Omit<Account, 'id' | 'createdAtMs' | 'reservedBy' | 'reservedAt'>;
