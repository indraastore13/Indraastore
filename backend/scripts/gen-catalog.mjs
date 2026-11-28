// Membuat pb_hooks/catalog.js (DATA AWAL layanan) dari src/modules/services/data/services.ts milik frontend.
// Sejak layanan dikelola dari panel admin (tabel `services`), file ini HANYA dipakai migrasi 1760000013 untuk mengisi
// tabel itu sekali saja pada database baru. Mengubah services.ts tidak lagi mengubah layanan di server yang sudah berjalan.
// Jalankan hanya bila ingin mengganti data awal untuk database baru:
//   node scripts/gen-catalog.mjs ../indraa-store/src/modules/services/data/services.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const src = process.argv[2];
if (!src) { console.error('Pakai: node scripts/gen-catalog.mjs <path/services.ts>'); process.exit(1); }
const text = readFileSync(src, 'utf8');
const start = text.indexOf('SERVICES: Service[] = [');
const open = text.indexOf('[', start + 'SERVICES: Service'.length + 2);
const end = text.indexOf('\n];', open);
if (start < 0 || open < 0 || end < 0) { console.error('Format services.ts tidak dikenali.'); process.exit(1); }
const arr = new Function('return ' + text.slice(open, end + 2))();
const slim = arr.map(s => ({ id: s.id, name: s.name, price: s.price, category: s.category, sub: s.sub || s.category, tag: s.tag || '', badge: s.badge || '' }));
if (new Set(slim.map(s => s.id)).size !== slim.length) { console.error('ID layanan ada yang ganda.'); process.exit(1); }
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'pb_hooks', 'catalog.js');
writeFileSync(out, '// DIHASILKAN OTOMATIS oleh scripts/gen-catalog.mjs - jangan diedit manual.\nmodule.exports = ' + JSON.stringify(slim) + ';\n');
console.log(`OK: ${slim.length} layanan -> ${out}`);
