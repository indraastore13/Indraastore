import type { Status } from './types';

export const statusMap: Record<Status, string> = { pending: 'Menunggu', process: 'Diproses', done: 'Selesai', cancel: 'Dibatalkan' };
