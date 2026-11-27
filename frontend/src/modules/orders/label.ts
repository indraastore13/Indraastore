import type { Order } from './types';

// Nama layanan beserta jumlahnya bila lebih dari satu, mis. "Normal Raid 1X ×3".
export const orderLabel = (o: Pick<Order, 'service' | 'qty'>): string => (o.qty > 1 ? `${o.service} ×${o.qty}` : o.service);
