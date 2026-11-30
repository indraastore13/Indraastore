// Menjalankan semua tes logika di folder ini, masing-masing di proses terpisah. Hanya butuh Node.
const { readdirSync } = require('fs');
const { spawnSync } = require('child_process');
const path = require('path');
let failed = 0;
for (const f of readdirSync(__dirname).filter((x) => x.endsWith('.test.js')).sort()) {
  console.log('\n== ' + f);
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit' });
  if (r.status !== 0) { failed++; console.log('GAGAL: ' + f); }
}
console.log(failed ? '\n' + failed + ' berkas tes gagal' : '\nSemua tes logika lolos');
process.exit(failed ? 1 : 0);
