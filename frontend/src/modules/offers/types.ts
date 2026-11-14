export type OfferStatus = 'pending' | 'approved' | 'rejected';
export interface Offer {
  id: string; user: string; nama: string; level: number; harga: number;
  gamepass: string; permanent: string; fruitInv: string; item: string; title: string; keterangan: string;
  foto: string; contact: string; status: OfferStatus; adminNote: string; listedId: string; createdAtMs: number;
}
export type OfferInput = Pick<Offer, 'nama' | 'level' | 'harga' | 'gamepass' | 'permanent' | 'fruitInv' | 'item' | 'title' | 'keterangan' | 'foto' | 'contact'>;
export const OFFER_LABEL: Record<OfferStatus, string> = { pending: 'Menunggu penilaian', approved: 'Disetujui', rejected: 'Ditolak' };
export const OFFER_BADGE: Record<OfferStatus, string> = { pending: 'status-pending', approved: 'status-done', rejected: 'status-cancel' };
