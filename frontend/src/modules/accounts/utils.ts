import type { Account } from './types';

export const RESERVE_TIMEOUT_MS = 15 * 60 * 1000;

export function effectiveAccStatus(a: Account): Account['status'] {
  if (a.status === 'reserved' && a.reservedAt && Date.now() - a.reservedAt > RESERVE_TIMEOUT_MS) return 'tersedia';
  return a.status || 'tersedia';
}
