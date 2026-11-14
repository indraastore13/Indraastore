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
sudo cp backend/pb_migrations/*.js /opt/pocketbase-joki/pb_migrations/   # wajib kali ini: 1760000002_email_verification.js
sudo chown -R apptimely:apptimely /opt/pocketbase-joki
sudo systemctl restart pocketbase-joki
curl http://127.0.0.1:8110/ib/health
```

## Verifikasi email & lupa password (kode 6 digit dari Gmail)
Daftar tidak langsung masuk: server mengirim kode 6 digit ke email, akun baru aktif setelah kode benar. Menu **Lupa password?** di halaman Masuk
mengirim kode untuk mengatur password baru. Email dikirim lewat SMTP yang sudah diatur di PocketBase.

Syarat (sekali saja): PocketBase dashboard > Settings > Mail settings: SMTP aktif (`smtp.gmail.com`, port 587, akun Gmail + App Password),
dan **Sender address = alamat Gmail yang sama**. Tes dengan tombol "Send test email".

Aturan keamanannya (kode ada di `backend/pb_hooks/otp.js` dan `auth_otp.pb.js`):
- kode 6 digit dari RNG kriptografis, berlaku 10 menit, sekali pakai, hanya hash-nya yang disimpan
- maksimal 5 kali salah per kode, jeda 60 detik antar kiriman, maksimal 5 kiriman/jam per email, maksimal 60 email/jam seluruh toko
- daftar memakai "ticket" rahasia yang hanya dipegang browser pendaftar, jadi orang lain tidak bisa membajak pendaftaran email Anda
- "Lupa password" selalu membalas sama untuk email terdaftar maupun tidak (tidak bisa dipakai menebak email)
- reset password mencabut semua sesi lama; akun yang belum terverifikasi tidak bisa punya sesi dari jalur mana pun
- alur bawaan PocketBase (tautan reset/verifikasi, login bawaan untuk akun belum terverifikasi) dimatikan agar tidak jadi jalan belakang
- akun yang sudah ada sebelum fitur ini otomatis ditandai terverifikasi oleh migrasi, supaya tidak ada yang terkunci (termasuk admin)

Disarankan juga: di Cloudflare (gratis) pasang Rate Limiting / Turnstile untuk `api.indraastore.my.id/ib/auth/*` agar bot tidak membanjiri form.

## Animasi pembuka
`frontend/src/shared/components/IntroSplash.tsx` (+ `.css`): slide otomatis dengan teks muncul huruf demi huruf, tombol Lewati, otomatis dilewati
bagi pengguna dengan pengaturan "kurangi gerakan". Isi slide dan durasi ada di bagian atas file. `ONCE_PER_SESSION = true` agar hanya tampil sekali per tab.

## Daftar layanan / harga dasar berubah
Edit `frontend/src/modules/services/data/services.ts`, lalu dari folder `backend`:
```bash
node scripts/gen-catalog.mjs ../frontend/src/modules/services/data/services.ts
```
Commit `backend/pb_hooks/catalog.js`, lalu perbarui VM seperti di atas.

## Catatan migrasi
`backend/pb_migrations/` berisi `1760000000_indraa_init.js` (skema final), `1760000001_uploads_uid.js`, dan `1760000002_email_verification.js` (kode verifikasi). Di server ada migrasi lama
(`*_created_joki/orders/testimonials`, `*_updated_users`) yang sudah tercatat terpakai dan sengaja tidak disalin ke sini,
karena akan bentrok dengan skema baru kalau database dibuat dari nol.
