export const fmt = (n: number) => 'Rp ' + n.toLocaleString('id-ID');
export const fmtShort = (n: number) => {
  if (n >= 1_000_000) return 'Rp ' + n / 1_000_000 + 'jt';
  if (n >= 1_000) return 'Rp ' + n / 1_000 + 'k';
  return 'Rp ' + n;
};
export const csv = (s?: string) => (s || '').split(',').map(x => x.trim()).filter(Boolean);

export const byNewest = <T extends { createdAtMs?: number }>(list: T[]) =>
  [...list].sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));

export const stars = (rating: number | string) => {
  const r = Math.max(1, Math.min(5, parseInt(String(rating), 10) || 5));
  return '★'.repeat(r) + '☆'.repeat(5 - r);
};
