# Indraa Store

```
frontend/   React + TypeScript (modular). Di-build dan di-host oleh Cloudflare Pages (gratis, dari repo ini)
backend/    PocketBase (pb_hooks + pb_migrations) untuk VM Proxmox. TIDAK ikut ke Cloudflare Pages
docs/       panduan awal
```

Alamat: website `https://indraastore.my.id`, API `https://api.indraastore.my.id` (Cloudflare Tunnel ke VM).

## Cloudflare Pages (sekali saja)
Dashboard Cloudflare > Workers & Pages > Create application > Pages > Connect to Git > pilih repo ini.

| Pengaturan | Isi |
|---|---|
| Production branch | `main` |
| Framework preset | None |
| Root directory (advanced) | `frontend` |
| Build command | `npm run set-api -- $API_ORIGIN && npm run build` |
| Build output directory | `dist` |
| Environment variables | `API_ORIGIN` = `https://api.indraastore.my.id` (tanpa garis miring dan tanpa `/ib`); `NODE_VERSION` = `22` |

Setelah build pertama selesai: project > Custom domains > tambahkan `indraastore.my.id` dan `www.indraastore.my.id`.

Setiap `git push` ke `main` membangun dan memasang ulang website otomatis.

## Perbarui backend di VM
```bash
cd ~/indraa-store            # clone repo ini di VM
git pull
sudo cp backend/pb_hooks/*.js /opt/pocketbase-joki/pb_hooks/
sudo cp backend/pb_migrations/*.js /opt/pocketbase-joki/pb_migrations/   # wajib kali ini: 1760000001_uploads_uid.js
sudo chown -R apptimely:apptimely /opt/pocketbase-joki
sudo systemctl restart pocketbase-joki
curl http://127.0.0.1:8110/ib/health
```

## Daftar layanan / harga dasar berubah
Edit `frontend/src/modules/services/data/services.ts`, lalu dari folder `backend`:
```bash
node scripts/gen-catalog.mjs ../frontend/src/modules/services/data/services.ts
```
Commit `backend/pb_hooks/catalog.js`, lalu perbarui VM seperti di atas.

## Catatan migrasi
`backend/pb_migrations/` hanya berisi `1760000000_indraa_init.js` (skema final). Di server ada migrasi lama
(`*_created_joki/orders/testimonials`, `*_updated_users`) yang sudah tercatat terpakai dan sengaja tidak disalin ke sini,
karena akan bentrok dengan skema baru kalau database dibuat dari nol.
