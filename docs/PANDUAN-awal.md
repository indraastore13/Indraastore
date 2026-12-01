# Indraa Store: panduan dari awal

Isi repo:

```
frontend/   React + TypeScript. Di-build dan dipasang otomatis oleh Cloudflare Pages dari GitHub
backend/    PocketBase: pb_hooks, pb_migrations, scripts (termasuk smoke-test.sh), deploy, fcm-sender. Dipasang di VM, TIDAK ikut ke Cloudflare
docs/       panduan (file ini), CAPTCHA.md, ANDROID-DAN-PUSH.md
```

Susunan akhirnya:

```
Pengunjung -> Cloudflare Pages (www.indraastore.my.id), dibuild dari repo GitHub ini
                  | fetch HTTPS
                  v
          api.indraastore.my.id  ->  Cloudflare Tunnel  ->  VM apptimely: PocketBase toko (/opt/pocketbase-joki) di 127.0.0.1:8110
```

Dua alamat yang dipakai di seluruh panduan ini (ganti kalau Anda memakai domain lain):

- **ALAMAT_FRONTEND**: `https://www.indraastore.my.id` (dan `https://indraastore.my.id`)
- **ALAMAT_API**: `https://api.indraastore.my.id`

Backend sudah diuji di PocketBase sungguhan (hook, migrasi, cron). Uji otomatis yang bisa Anda jalankan sendiri kapan saja ada di `backend/scripts/smoke-test.sh` (lihat Langkah 3 dan 9).

## Kenapa login memakai token, bukan cookie

Frontend dan API beda domain. Cookie lintas-situs diblokir banyak browser (Safari, mode privat, Brave), sehingga login gagal acak. Frontend ini memakai token yang disimpan di browser dan dikirim lewat header `Authorization`.

## Langkah 1: Siapkan repo di komputer

Clone repo ini (atau ekstrak zip-nya), lalu pasang dependensi frontend:

```powershell
cd frontend
npm install
```

Pengembangan lokal: `npm run dev` (http://localhost:5173). Kalau memakai API lokal atau lain, ubah dulu alamat API dengan `npm run set-api -- https://ALAMAT_API` (jangan ikut ter-commit kalau hanya untuk uji).

## Langkah 2: Siapkan PocketBase di VM

Toko memakai PocketBase di folder `/opt/pocketbase-joki`, service `pocketbase-joki`, port **8110** (versi yang terpasang di VM saat ini 0.40.5). Migrasi di `backend/pb_migrations/` menangani sisanya:

- `1760000000_indraa_init.js` membuat skema dasar. `orders` lama yang kosong diganti `orders` baru; kalau ternyata berisi data, migrasi berhenti dengan pesan jelas dan tidak ada yang terhapus.
- `users` dipakai bersama: hanya ditambah field `username`, `ingame`, dan `role` (kalau belum ada). Akun yang sudah ada tidak berubah.
- Migrasi berikutnya menambah verifikasi email, pengajuan jual akun, antrean email dan promo, data akses akun joki, perangkat push, iklan, jumlah per layanan, pesanan akun, dan tabel `services`. Semuanya berjalan otomatis saat PocketBase dijalankan ulang.

## Langkah 3: Backup lalu uji

Backup konsisten tanpa menghentikan service:

```bash
sudo sqlite3 /opt/pocketbase-joki/pb_data/data.db ".backup '/home/apptimely/backup-data-joki.db'"
ls -l /home/apptimely/backup-data-joki.db        # ukuran harus wajar (ratusan KB atau lebih), bukan 18 byte
```

Kirim file backend ke VM (dari komputer Anda, folder utama repo):

```powershell
ssh apptimely@192.168.1.200 "mkdir -p ~/update"
scp -r backend/pb_hooks backend/pb_migrations backend/scripts apptimely@192.168.1.200:~/update/
```

Untuk migrasi yang berisiko, uji dulu di **salinan** supaya service asli aman:

```bash
rm -rf /tmp/pbtest && cp -a /opt/pocketbase-joki /tmp/pbtest
cp ~/update/pb_hooks/*.js /tmp/pbtest/pb_hooks/
cp ~/update/pb_migrations/*.js /tmp/pbtest/pb_migrations/
cd /tmp/pbtest
(./pocketbase serve --http=127.0.0.1:8199 --hooksPool=4 > /tmp/pbtest.log 2>&1 &); sleep 8
curl -s http://127.0.0.1:8199/ib/health; echo
bash ~/update/scripts/smoke-test.sh http://127.0.0.1:8199
pkill -f 'pocketbase serve --http=127.0.0.1:8199'
tail -20 /tmp/pbtest.log
```

Hasil yang benar: health `{"ok":true}`, smoke test berakhir `0 gagal`, dan log tanpa kata `error`. Kalau ada yang gagal, **berhenti di sini** dan kirim keluarannya; PocketBase asli belum tersentuh.

Catatan untuk salinan: ia memakai pengaturan SMTP yang sama dengan server asli, jadi bisa ikut mengirim email antrean. Jangan jalankan `SMOKE_ORDER=1` di sana kecuali Anda siap menerima email uji pesanan di alamat admin. Penjelasan semua pemeriksaan ada di awal file `smoke-test.sh`.

## Langkah 4: Pasang ke PocketBase asli

Pertama kali (atau saat pengaturan service berubah), pasang pengaturan lewat override:

```bash
sudo systemctl edit pocketbase-joki
```

Di editor, tempel isi `backend/deploy/pocketbase-joki.override.conf` dan ganti nilai `ALAMAT_...` (termasuk `PUBLIC_URL`, wajib diisi). Rahasia (kunci enkripsi, secret push, secret CAPTCHA) **tidak** ditulis di sini: taruh di `/etc/indraa/pocketbase.env` (root, mode 600, contoh `backend/deploy/pocketbase-joki.env.example`); langkahnya ada di `docs/KEAMANAN.md` bagian 3.2. Lalu simpan. Setelah itu lihat **Memasang update server** di bawah untuk menyalin file dan menjalankan ulang service.

## Langkah 5: Alamat API (HTTPS)

`api.indraastore.my.id` diarahkan lewat Cloudflare Tunnel ke VM. Browser menolak halaman HTTPS yang memanggil API HTTP, jadi alamat ini wajib HTTPS. Tes dari HP atau komputer: buka `https://api.indraastore.my.id/ib/health`, harus muncul `{"ok":true}`. Jangan lanjut sebelum ini berhasil.

Kalau tunnel langsung menuju 8110, panel admin `/_/` ikut terbuka ke internet (`smoke-test.sh` pada alamat https akan menandainya GAGAL). Pakai password superuser yang kuat, isi **Superuser IPs** di Settings, atau teruskan hanya jalur yang dipakai website (contohnya `backend/deploy/nginx-api-only.conf`: hanya `/ib/` dan `/api/files/`). Samakan daftar `--origins` di service dengan alamat website, dan sertakan `https://localhost` untuk aplikasi Android.

## Langkah 6: Superuser dan keamanan

Kalau Anda sudah bisa masuk ke panel PocketBase, lewati pembuatan superuser. Kalau belum:

```bash
cd /opt/pocketbase-joki
sudo -u apptimely ./pocketbase superuser create EMAIL_ANDA@contoh.com 'PasswordYangKuat'
```

Jangan pakai `upsert` dengan email yang sudah ada karena itu mengganti passwordnya.

Di panel PocketBase:

1. **Settings > Application**: isi *Application URL* dengan alamat website, aktifkan *Rate limiting* (aturan `POST /ib/auth/login`, mis. 10 permintaan per 60 detik) dan pakai header IP proxy `CF-Connecting-IP` karena lalu lintas lewat Cloudflare.
2. **Settings > Backups**: jadwal harian, simpan 7 salinan. Salin juga ke komputer atau penyimpanan lain secara berkala.
3. **Collections > users**: *Auth duration* menentukan berapa lama token login berlaku (86400 detik = 1 hari).

Perlindungan yang sudah ada di kode:

- Batas gagal login per email: 5 kali salah dalam 15 menit, lalu email itu dikunci 15 menit (`loginlock.js`).
- Kode verifikasi dan reset password punya batas kirim dan batas percobaan (lihat README).
- CAPTCHA Cloudflare Turnstile di daftar, masuk, dan lupa password. Panduan lengkap dan urutan memasangnya ada di `docs/CAPTCHA.md` (secret diisi di server paling akhir).

## Langkah 7: Website di Cloudflare Pages

Website dibuild dan dipasang otomatis oleh Cloudflare setiap `git push` ke `main`. Pengaturan Pages (sekali saja) ada di tabel pada README bagian *Cloudflare Pages*: root directory `frontend`, build command `npm run set-api -- $API_ORIGIN && npm run build`, output `dist`, variabel `API_ORIGIN` dan `NODE_VERSION`.

Alur memasang perubahan frontend:

```powershell
cd frontend
npm run build            # pengecekan lokal: tsc lalu vite build
cd ..
git status               # periksa file yang akan masuk
git add backend frontend/src docs README.md
git commit -m "pesan perubahan"
git push
```

Lalu buka dashboard Cloudflare > Workers & Pages > project > Deployments, tunggu status Success, dan buka website dengan Ctrl+Shift+R. Folder `dist` tidak perlu diunggah dan tidak ikut Git. Hati-hati dengan `git add .` atau `git add -A`: folder `frontend/android` ikut terbawa. Pilih folder yang jelas seperti contoh di atas, dan periksa `git status` sebelum commit.

## Langkah 8: Jadikan akun Anda admin

Server sengaja tidak memberi admin otomatis berdasarkan email, supaya orang lain tidak bisa mengambil alih dengan mendaftar duluan.

1. Di website, **daftar** seperti pengguna biasa dan verifikasi email dengan kode 6 digit.
2. Buka panel PocketBase > koleksi **users** > klik akun Anda > ubah `role` menjadi `admin` > simpan.
3. Di website, keluar lalu masuk lagi. Menu **Admin** muncul.

## Langkah 9: Cek terakhir

Jalankan uji otomatis di VM (aman untuk server asli, tidak membuat akun, pesanan, atau email):

```bash
bash ~/update/scripts/smoke-test.sh http://127.0.0.1:8110
bash ~/update/scripts/smoke-test.sh https://api.indraastore.my.id
```

Hasil yang benar: `0 gagal`. Skrip ini memeriksa health, daftar layanan, bahwa endpoint admin dan data pribadi menolak tamu, bahwa token ngawur ditolak, dan bahwa data koleksi tidak terbaca lewat API bawaan PocketBase. Satu baris melaporkan CAPTCHA di server sedang menyala atau mati. Bagian akun uji (opsional) dijelaskan di awal file skrip.

Lalu cek manual: daftar dan masuk, tambah layanan ke keranjang dan checkout, lihat halaman Pesanan, buka panel Admin, unggah foto saat menambah akun, dan coba beli satu akun dengan akun pengguna biasa.

## Memasang update server

Repo hanya ada di komputer Anda (tidak ada clone di VM), jadi file backend dikirim lewat `scp`. Urutan: **server dulu, baru website**.

```powershell
ssh apptimely@192.168.1.200 "mkdir -p ~/update"
scp -r backend/pb_hooks backend/pb_migrations backend/scripts apptimely@192.168.1.200:~/update/
```

Di VM:

```bash
sudo systemctl stop pocketbase-joki
sudo cp -r /opt/pocketbase-joki/pb_data ~/pb_data_cadangan_$(date +%F)
sudo cp ~/update/pb_migrations/*.js /opt/pocketbase-joki/pb_migrations/
sudo cp ~/update/pb_hooks/*.js /opt/pocketbase-joki/pb_hooks/
sudo chown -R apptimely:apptimely /opt/pocketbase-joki/pb_hooks /opt/pocketbase-joki/pb_migrations
sudo systemctl start pocketbase-joki
sleep 8
curl http://127.0.0.1:8110/ib/health
bash ~/update/scripts/smoke-test.sh http://127.0.0.1:8110
journalctl -u pocketbase-joki -n 20 --no-pager
```

Hasil yang benar: `{"ok":true}`, smoke test `0 gagal`, dan log berakhir `Server started` tanpa galat. Untuk update kecil tanpa migrasi, hentikan service dan cadangan boleh dilewati, cukup salin file lalu `sudo systemctl restart pocketbase-joki`. File yang sudah dihapus dari repo tidak otomatis terhapus di VM.

Membatalkan update yang bermasalah: `sudo systemctl stop pocketbase-joki`, kembalikan file lama atau salinan `pb_data` dari cadangan, lalu `sudo systemctl start pocketbase-joki`.

## Yang dijamin server

- Harga dan nama layanan pesanan dihitung server dari tabel `services` (dikelola admin); nilai dari browser diabaikan. Pesanan ditolak saat toko tutup, layanan disembunyikan, atau stok buah habis.
- Kode pesanan `BJK-001, 002, ...` dibuat dalam satu transaksi, tanpa kode ganda.
- Pembelian akun menahan akun 15 menit dan membuat pesanan (kode `BJK-xxx`) yang diproses admin di panel Pesanan; reservasi kedaluwarsa dibatalkan otomatis tiap menit. Maksimal 2 reservasi aktif per pengguna.
- Pengguna biasa hanya bisa membatalkan pesanan miliknya yang masih `pending`; sisanya khusus admin.
- Pengguna yang diblokir admin langsung kehilangan semua sesi, tidak bisa masuk atau memesan; blokir bisa dibuka lagi dari panel Pengguna.
- Aksi admin yang berhasil (ubah status atau hapus pesanan, layanan, harga, promo, blokir, dan sebagainya) tercatat di panel **Aktivitas** selama 180 hari, tanpa isi data sensitif.
- Pemilik testimoni bisa mengubah dan menghapus testimoninya sendiri (kecuali nama dan pemilik); testimoni buatan admin hanya bisa diubah admin.
- Aturan API koleksi PocketBase dikunci; data hanya bisa diakses lewat route `/ib`. Satu pengecualian yang disengaja: berkas foto di koleksi `uploads` bisa dibuka publik lewat URL-nya.

## Perawatan

- Daftar layanan dan harga: kelola dari panel admin, menu **Layanan** (tambah, ubah, sembunyikan, hapus). Tidak perlu mengedit `services.ts` atau deploy.
- Masa berlaku token login mengikuti *Auth duration* koleksi `users` di panel PocketBase. Logout hanya membuang token di browser; untuk memaksa semua perangkat keluar, ganti password akun itu.
- Mengubah alamat website: `sudo systemctl edit pocketbase-joki`, ubah `--origins`, lalu restart service. Ubah juga `SITE_URL` di `frontend/src/core/config.ts`.
- Cek log server sesekali: `journalctl -u pocketbase-joki -n 50 --no-pager`. Panel **Aktivitas** menunjukkan siapa mengubah apa di panel admin (berguna kalau ada admin kedua).
- Dashboard punya pilihan rentang tanggal; untuk memeriksa angka bulan tertentu, pakai *Pilih tanggal*.

## Jika ada masalah

| Gejala | Penyebab biasa |
|---|---|
| Konsol browser menulis `CORS` atau `blocked` | `--origins` tidak sama persis dengan alamat website (termasuk `https://` dan `www`). Edit lewat `sudo systemctl edit pocketbase-joki`, lalu `sudo systemctl daemon-reload && sudo systemctl restart pocketbase-joki` |
| `Refused to connect` atau data tidak termuat | Alamat API di build salah. Periksa variabel `API_ORIGIN` di Cloudflare Pages, lalu deploy ulang |
| `Koneksi database belum dikonfigurasi` | Build lama masih tampil. Tunggu deployment Success, lalu Ctrl+Shift+R |
| Foto yang diunggah tidak tampil | `PUBLIC_URL` di file service kosong atau salah |
| `404` pada `/ib/...` | `pb_hooks` belum terbaca. Cek `journalctl -u pocketbase-joki` dan pastikan folder dimiliki user `apptimely` |
| Migrasi berhenti dengan pesan "Koleksi lama 'orders' berisi N data" | Ada data di `orders` lama. Jangan dipaksa; periksa dulu isi koleksi itu di panel PocketBase |
| Migrasi gagal menambah field ke `users` | Tambah manual di panel: `username` (text), `ingame` (text), `role` (select: user, admin), lalu restart |
| Semua login ditolak dengan "Verifikasi keamanan gagal" | CAPTCHA menyala tapi token tidak terkirim (APK lama) atau secret salah. Lihat `docs/CAPTCHA.md` |
| Daftar atau lupa password gagal mengirim email | SMTP di panel PocketBase belum aktif atau Sender address tidak sama dengan akun Gmail |

## Data akses akun joki (username, password, 2 backup code)

Saat checkout layanan joki, pelanggan mengisi username Roblox, password, dan tepat 2 backup code. Isinya disimpan di koleksi `order_creds` dalam bentuk **terenkripsi** (AES-256), tidak pernah polos. Admin membukanya dari tombol **Akses akun** di panel Pesanan (tiap pembukaan dicatat di log: siapa dan checkout mana, tanpa isinya).

### Pasang kunci enkripsi (wajib, sekali saja)

```bash
openssl rand -hex 16        # hasilnya 32 karakter, salin
sudo systemctl edit pocketbase-joki
# tambahkan:
#   [Service]
#   Environment=INDRAA_CRED_KEY=HASIL_32_KARAKTER_TADI
sudo systemctl restart pocketbase-joki
```

- Tanpa kunci yang valid, checkout joki ditolak (data tidak pernah disimpan polos).
- Simpan salinan kunci di tempat terpisah dari backup database. Backup `pb_data` saja tidak cukup untuk membuka data. Kunci hilang/berubah = data yang sedang tersimpan tidak terbaca lagi.
- **Uji dulu sebelum dibuka ke pelanggan**: login sebagai admin, lalu buka `GET /ib/admin/creds-status` (mis. lewat DevTools). Hasil harus `{"keyReady":true,"roundtrip":true}`. Lalu buat satu pesanan joki percobaan dan buka lewat **Akses akun**.

### Kapan data dihapus

- Otomatis begitu semua pesanan dalam satu checkout berstatus Selesai atau Batal, atau dihapus.
- Jaring pengaman: cron tiap 30 menit menghapus data yang pesanannya sudah selesai/hilang, dan semua data yang lebih tua dari 30 hari.
- Pelanggan bisa memperbarui data (mis. backup code terpakai) lewat **Perbarui data akun** di halaman Pesanan selama pesanan masih berjalan.

### Kebiasaan yang tetap perlu

- Hanya satu orang yang jadi admin website; pakai password kuat dan aktifkan 2-step di akun email/Cloudflare/GitHub.
- Salin kredensial hanya untuk dipakai login, jangan ditempel ke chat, spreadsheet, atau catatan.
- Setelah pesanan selesai, ingatkan pelanggan mengganti password dan membuat ulang backup code.

## Notifikasi admin, banner promo, dan pengecekan otomatis

### Email untuk admin
Tiap checkout baru dan tiap pembatalan oleh pembeli mengirim email ke admin (lewat antrean email yang sama dengan notifikasi pembeli). Isinya layanan, total, pembeli, username Roblox, dan penanda apakah data akun joki sudah diisi. Password dan backup code **tidak pernah** ada di email.

- Tujuan bawaan: `Indraastore70@gmail.com`. Untuk mengganti tanpa mengubah kode: `sudo systemctl edit pocketbase-joki`, tambahkan `Environment=INDRAA_NOTIFY_EMAIL=alamat@contoh.com`, lalu restart service.

### Banner promo di beranda
Di panel admin → Promo, centang **Tampilkan di beranda (banner)** pada kode yang ingin diiklankan. Banner hanya tampil bila kode aktif, dalam periode berlaku, dan kuotanya belum habis. Kode tanpa centang tidak pernah terlihat publik. Kolom baru `featured` dibuat otomatis oleh migrasi `1760000006_promo_featured.js` saat PocketBase restart.

Cara memasang update server ada di bagian **Memasang update server** di atas. Cek cepat untuk banner promo:
```bash
curl -s https://api.indraastore.my.id/ib/promo/featured; echo     # harus {"promo":null} bila belum ada promo yang dicentang
```

### Pengecekan otomatis (GitHub Actions)
Berkas `.github/workflows/check.yml` menjalankan pengecekan tipe + build frontend dan pengecekan sintaks file server tiap push ke `main` dan tiap pull request. Hasilnya terlihat di tab **Actions** dan sebagai tanda centang/silang di commit. Tidak perlu pengaturan tambahan.
