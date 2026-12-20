// Mengisi alamat API di semua tempat sekaligus (config.ts, index.html, public/_headers, vercel.json).
// Pemakaian:  node scripts/set-api.mjs https://api-toko.domainanda.com
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const origin = (process.argv[2] || '').trim().replace(/\/+$/, '');
if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(origin)) {
  console.error('Pakai: node scripts/set-api.mjs https://api-toko.domainanda.com\n(harus https, tanpa garis miring dan tanpa /ib di akhir)');
  process.exit(1);
}
// Turnstile (CAPTCHA) butuh script, frame, dan koneksi ke Cloudflare; ikut dijaga saat alamat API diganti.
const CF = 'https://challenges.cloudflare.com';
// Cloudflare Web Analytics: beacon mengirim data ke domain ini, jadi ikut dijaga di connect-src.
const CFI = 'https://cloudflareinsights.com';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const edits = [
  ['src/core/config.ts', /const API_ORIGIN = '[^']*';/, `const API_ORIGIN = '${origin}';`],
  ['index.html', /connect-src 'self'[^;]*; frame-src [^;]*;/, `connect-src 'self' ${origin} ${CF} ${CFI}; frame-src ${CF};`],
  ['public/_headers', /connect-src 'self'[^;]*; frame-src [^;]*;/, `connect-src 'self' ${origin} ${CF} ${CFI}; frame-src ${CF};`],
  ['vercel.json', /connect-src 'self'[^;]*; frame-src [^;]*;/, `connect-src 'self' ${origin} ${CF}; frame-src ${CF};`],
];
for (const [file, re, to] of edits) {
  const p = join(root, file);
  const text = readFileSync(p, 'utf8');
  if (!re.test(text)) { console.error(`GAGAL: pola tidak ditemukan di ${file}`); process.exit(1); }
  writeFileSync(p, text.replace(re, to));
  console.log(`OK  ${file}`);
}
console.log(`\nAlamat API diatur ke ${origin}. Lanjut: npm run build`);
