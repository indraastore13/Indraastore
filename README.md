# Indraa Store

```
frontend/   React + TypeScript (modular). Di-build dan di-host oleh Cloudflare Pages (gratis, dari repo ini)
backend/    PocketBase (pb_hooks + pb_migrations) untuk VM Proxmox. TIDAK ikut ke Cloudflare Pages
docs/       panduan awal, CAPTCHA, Android + push
```

Alamat: website `https://www.indraastore.my.id`, API `https://api.indraastore.my.id` (Cloudflare Tunnel ke VM).

## Aplikasi Android + notifikasi push
Lihat `docs/ANDROID-DAN-PUSH.md` (APK lewat Capacitor, push pesanan masuk lewat FCM).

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
Repo ada di komputer (tidak ada clone di VM), jadi file backend dikirim lewat `scp`, lalu disalin ke folder PocketBase. Langkah lengkap dengan cadangan,
uji, dan cara membatalkan ada di `docs/PANDUAN-awal.md` bagian *Memasang update server*. Ringkasnya:
```powershell
ssh apptimely@192.168.1.200 "mkdir -p ~/update"
scp -r backend/pb_hooks backend/pb_migrations backend/scripts apptimely@192.168.1.200:~/update/
```
```bash
sudo cp ~/update/pb_migrations/*.js /opt/pocketbase-joki/pb_migrations/
sudo cp ~/update/pb_hooks/*.js /opt/pocketbase-joki/pb_hooks/
sudo chown -R apptimely:apptimely /opt/pocketbase-joki/pb_hooks /opt/pocketbase-joki/pb_migrations
sudo systemctl restart pocketbase-joki
bash ~/update/scripts/smoke-test.sh http://127.0.0.1:8110     # harus berakhir "0 gagal"
```

## Keamanan
Audit keamanan, perbaikan, dan daftar yang harus dicek sendiri (panel PocketBase tertutup dari internet, rahasia di `EnvironmentFile`, Firebase lama, Cloudflare, VM)
ada di `docs/KEAMANAN.md`. Hampir semua pemeriksaan teknisnya bisa dijalankan dengan `smoke-test.sh` pada alamat https.

## Uji server (smoke test)
`backend/scripts/smoke-test.sh ALAMAT_SERVER` memeriksa server yang sedang berjalan: health, daftar layanan, endpoint admin menolak tamu dan token ngawur,
data koleksi tidak terbaca lewat API bawaan PocketBase, dan status CAPTCHA. Bagian utamanya aman dijalankan di server asli. Bagian akun uji
(`SMOKE_EMAIL`, `SMOKE_PASSWORD`, `SMOKE_ORDER=1`) dijelaskan di awal file skrip dan sebaiknya hanya dipakai di salinan uji.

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

## Kepercayaan pembeli, profil, jual akun, panel admin, SEO
**Kepercayaan pembeli** (`modules/help/content.ts`, `modules/home/components/TrustSection.tsx`): bagian "Kenapa Indraa Store" di beranda memakai angka asli dari `GET /ib/stats`
(pesanan selesai, akun terjual, rata-rata rating, member). Kartu yang datanya masih nol otomatis disembunyikan. Testimoni dari pengguna yang punya pesanan berstatus selesai diberi tanda
"Pembelian terverifikasi" (dihitung server, tidak bisa dipalsukan dari browser). Halaman **Bantuan** (`/bantuan`) berisi tips transaksi aman dan FAQ. **Semua kalimat di `content.ts` harus Anda
periksa dan sesuaikan dengan kebijakan toko yang sebenarnya** (pembayaran, garansi, refund). Sengaja ditulis netral supaya tidak ada janji yang belum tentu Anda penuhi.

**Profil** (`/profil`): ubah username dan username in-game, ganti password (perlu password lama; sesi di perangkat lain otomatis dicabut), dan ringkasan pesanan.
Route: `PATCH /ib/auth/profile`, `POST /ib/auth/change-password` (`backend/pb_hooks/profile_offers.pb.js`).

**Jual akun** (`/jual-akun`): pengguna mengajukan akun (maks 3 pengajuan menunggu, maks 5 per hari, 1 sampai 5 foto). Form tidak menerima password atau email akun.
Admin menilai di panel **Pengajuan**: "Setujui dan tayangkan" membuat akun di halaman Akun dengan harga jual yang admin tetapkan; "Tolak" mengirim catatan alasan ke penjual.
Koleksi baru `account_offers` dibuat oleh migrasi `1760000003_account_offers.js`.

**Panel admin**: pencarian pesanan + ekspor CSV, grafik pendapatan 7 hari, pencarian pengguna + jumlah pesanan dan total belanja, panel Pengajuan dengan lencana jumlah yang menunggu.

**SEO**: tiap halaman punya alamat sendiri (`/layanan`, `/akun`, `/testimoni`, `/bantuan`, `/jual-akun`; lihat `core/lib/routes.ts`) dengan judul, deskripsi, canonical, dan Open Graph sendiri (`core/lib/seo.ts`).
Halaman pribadi (masuk, keranjang, pesanan, profil, admin) diberi `noindex`. Ada `robots.txt`, `sitemap.xml`, data terstruktur (WebSite, Organization, FAQPage di halaman Bantuan).
Cloudflare Pages otomatis menyajikan `index.html` untuk alamat seperti `/layanan` selama tidak ada file `404.html` di folder `frontend/public`. Jangan menambahkan `404.html`.
Setelah deploy, daftarkan `https://www.indraastore.my.id/sitemap.xml` di Google Search Console. Catatan: isi halaman dirender oleh JavaScript, jadi indeks Google lebih lambat daripada situs statis. Hasilnya cukup untuk
kata kunci merek dan halaman utama, tetapi tidak menyamai situs yang di-render di server.

## Email notifikasi
Pembeli dan penjual akun mendapat email otomatis (kode: `backend/pb_hooks/mailer.js`, `mail_queue.pb.js`):
- **Pesanan diterima** saat checkout (ringkasan item, potongan promo, total)
- **Status pesanan** diubah admin menjadi diproses, selesai, atau dibatalkan (pembeli membatalkan sendiri: tidak ada email)
- **Pengajuan jual akun** disetujui atau ditolak (beserta catatan admin)

Email tidak dikirim langsung. Setiap email masuk ke koleksi `mail_queue`, lalu cron `indraa-mail-queue` mengirim maksimal 15 email per menit
dan mencoba ulang sampai 3 kali bila SMTP gagal. Email yang sudah terkirim dihapus dari antrean; yang gagal terus dibuang setelah 2 hari.
Syaratnya sama dengan kode verifikasi: SMTP di PocketBase dashboard > Settings > Mail settings harus aktif.
Opsional: set env `SITE_URL` (default `https://www.indraastore.my.id`) bila alamat website berubah; dipakai untuk tombol di dalam email.
Memeriksa antrean: dashboard PocketBase > koleksi `mail_queue` (kolom `lastError` berisi alasan bila gagal).

## Kode promo
Admin mengelola kode di panel **Promo** (`modules/admin/panels/PromoPanel.tsx`). Setiap kode punya: jenis (persen atau nominal), besar potongan,
potongan maksimal (untuk persen), minimal belanja, kuota total, batas per pengguna, tanggal mulai dan berakhir, status aktif, dan catatan internal.
- Pembeli memasukkan kode di keranjang. Tombol **Pakai** hanya pratinjau; potongan sebenarnya dihitung ulang server saat pesanan dibuat
  (`POST /ib/orders` dengan field `promo`), jadi harga tidak bisa dimanipulasi dari browser.
- Satu kali checkout dihitung satu pemakaian. Diskon dibagi ke tiap baris pesanan; `price` di pesanan adalah harga setelah diskon
  (pendapatan di dashboard = harga yang dibayar). Kolom `promoCode` dan `discount` tercatat di tiap pesanan dan ikut ekspor CSV.
- Kuota dan jatah per pengguna diperiksa di dalam transaksi database. Pesanan yang dibatalkan tidak dihitung, jadi kuota kembali.
- Kode tidak bisa diubah setelah dibuat (riwayat pemakaian dicatat per kode). Menghapus kode tidak mengubah pesanan lama.
- Promo hanya untuk pesanan layanan di keranjang; pembelian akun lewat halaman Akun tidak memakai promo.
Route: `POST /ib/promo/check` (pembeli), `GET/POST /ib/promos`, `PATCH/DELETE /ib/promos/{id}` (admin), di `backend/pb_hooks/promo.pb.js`.

## Animasi pembuka
`frontend/src/shared/components/IntroSplash.tsx` (+ `.css`): slide otomatis dengan teks muncul huruf demi huruf, tombol Lewati, otomatis dilewati
bagi pengguna dengan pengaturan "kurangi gerakan". Isi slide dan durasi ada di bagian atas file. `ONCE_PER_SESSION = true` agar hanya tampil sekali per tab.

## Daftar layanan / harga
Daftar layanan ada di tabel `services` (server) dan dikelola dari **panel admin, menu Layanan**: tambah, ubah nama/harga/kategori,
sembunyikan, atau hapus, tanpa deploy. Stok buah dan buka/tutup toko tetap di menu Toko.
- Migrasi `1760000013_services.js` mengisi tabel itu SEKALI dari `backend/pb_hooks/catalog.js` (harga override lama ikut terbawa).
  Setelah itu `services.ts` dan `catalog.js` tidak memengaruhi server yang sudah berjalan. `services.ts` hanya cadangan tampilan
  sebelum data dari server tiba.
- Untuk mengganti data awal pada database BARU: edit `services.ts`, lalu dari folder `backend`
  `node scripts/gen-catalog.mjs ../frontend/src/modules/services/data/services.ts`.
- Layanan yang disembunyikan tidak tampil dan tidak bisa dipesan; layanan yang dihapus tidak mengubah pesanan lama.

## Blokir pengguna, catatan aktivitas admin, dan dashboard
- **Blokir** (panel Pengguna, tombol *Blokir* / *Buka blokir*): pengguna yang diblokir langsung keluar dari semua perangkat (token dicabut, `lib.js` `currentUser` menolaknya),
  tidak bisa masuk (balasan 403 `blocked: true`) atau memesan. Pesanan lama tetap tersimpan. Admin tidak bisa memblokir dirinya sendiri atau admin lain.
  Catatan alasan hanya untuk admin dan tidak pernah dikirim ke pengguna. Route: `PATCH /ib/users/{uid}/block` (`backend/pb_hooks/admin_tools.pb.js`);
  field `blocked` dan `blockedNote` dibuat migrasi `1760000014_block_audit.js`.
- **Aktivitas admin** (panel Aktivitas): siapa melakukan apa (ubah status atau hapus pesanan, akun, layanan, promo, iklan, testimoni, pengajuan, pengaturan toko,
  blokir atau hapus pengguna, buka data akses akun). Hanya aksi yang berhasil dicatat, tanpa password atau isi data akses akun. Disimpan 180 hari lalu dihapus
  otomatis (cron harian). Kode pencatat: `backend/pb_hooks/audit.js`; tiap handler admin baru sebaiknya memanggil `audit.log(...)` setelah penyimpanan sukses.
  Route: `GET /ib/admin/logs?page=&perPage=&type=`.
- **Dashboard**: pilihan rentang tanggal (7, 30, 90 hari, bulan ini, semua, atau tanggal sendiri). Kartu, grafik (harian, mingguan, atau bulanan menurut panjang rentang),
  dan layanan terlaris mengikuti rentang itu; pendapatan dibandingkan dengan periode sebelumnya yang sama panjang. Dihitung di browser dari daftar pesanan (maks 2000 pesanan terbaru dari server).
- **Tes logika**: `node backend/tests/run.js` menjalankan handler di Node dengan `$app` tiruan (izin, blokir, pencatatan). Ini tidak menggantikan `smoke-test.sh` di PocketBase sungguhan,
  dan ikut berjalan di GitHub Actions.

## Catatan migrasi
`backend/pb_migrations/` berisi `1760000000_indraa_init.js` (skema final) dan migrasi berikutnya dengan nomor berurutan (verifikasi email, pengajuan jual akun,
antrean email dan promo, data akses akun joki, perangkat push, iklan, jumlah per layanan, pesanan akun, tabel `services`). Migrasi baru dijalankan otomatis
saat PocketBase dijalankan ulang. Di server ada migrasi lama (`*_created_joki/orders/testimonials`, `*_updated_users`) yang sudah tercatat terpakai dan sengaja
tidak disalin ke sini, karena akan bentrok dengan skema baru kalau database dibuat dari nol.
