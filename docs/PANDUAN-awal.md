# Indraa Store: panduan dari awal

Isi paket:

```
indraa-lengkap/
  PANDUAN.md            <- file ini
  indraa-store/         <- FRONTEND (sudah dipatch). Ini yang di-build lalu diunggah ke HOSTING
  indraa-pocketbase/    <- BACKEND + database. Ini yang dipasang di VM apptimely. JANGAN diunggah ke hosting
```

Susunan akhirnya:

```
Pengunjung -> hosting Anda (isi folder dist hasil build)
                  | fetch HTTPS
                  v
          ALAMAT_API  ->  VM apptimely: PocketBase toko (/opt/pocketbase-joki) di 127.0.0.1:8110
```

Dua nama yang Anda tentukan sendiri (ganti di semua langkah):

- **ALAMAT_FRONTEND**: alamat website di hosting, mis. `https://tokomu.com`
- **ALAMAT_API**: subdomain baru untuk API, mis. `https://api-toko.tokomu.com`

> Catatan jujur: backend belum pernah dijalankan di PocketBase sungguhan (sandbox saya tanpa jaringan). Sintaks, uji unit helper, dan type-check TypeScript seluruh proyek frontend sudah lolos, tetapi langkah 6 (smoke test) adalah ujian sebenarnya. Kirim hasilnya ke saya jika ada yang aneh.

## Kenapa login memakai token, bukan cookie

Frontend dan API beda domain. Cookie lintas-situs diblokir banyak browser (Safari, mode privat, Brave), sehingga login gagal acak. Frontend ini sudah disesuaikan: token disimpan di browser dan dikirim lewat header `Authorization`.

## Langkah 1: Siapkan di komputer

Ekstrak `indraa-lengkap.zip`. Tidak ada file yang perlu Anda timpa manual.

## Langkah 2: Periksa PocketBase yang sudah ada (khusus VM apptimely Anda)

Toko memakai PocketBase yang sudah Anda siapkan: folder `/opt/pocketbase-joki`, service `pocketbase-joki`, port **8110**, versi 0.40.5. Tidak perlu memasang instance baru. Kondisi terakhir yang kita ketahui: koleksi `orders`, `joki`, dan `testimonials` kosong, dan `users` berisi 1 akun.

Migrasi toko otomatis menangani hal ini:

- `orders` lama (kosong) dihapus dan diganti `orders` baru. Kalau ternyata berisi data, migrasi berhenti dengan pesan jelas dan tidak ada yang terhapus.
- `users` dipakai bersama: hanya ditambah field `username` dan `ingame` (dan `role` jika belum ada). Akun yang sudah ada tidak berubah.
- `joki` dan `testimonials` dibiarkan (kosong, tidak dipakai). Boleh dihapus nanti lewat panel.

## Langkah 3: Backup lalu uji di salinan

Backup konsisten tanpa menghentikan service:

```bash
sudo sqlite3 /opt/pocketbase-joki/pb_data/data.db ".backup '/home/apptimely/backup-data-joki.db'"
ls -l /home/apptimely/backup-data-joki.db        # ukuran harus sekitar 180 KB, bukan 18 byte
sqlite3 /home/apptimely/backup-data-joki.db "select count(*) from users;"    # harus 1
```

Kirim folder backend ke VM (dari komputer Anda):

```bash
scp -r indraa-pocketbase apptimely@IP_VM:~/
```

Uji migrasi di **salinan** dulu supaya service asli aman:

```bash
rm -rf /tmp/pbtest && cp -a /opt/pocketbase-joki /tmp/pbtest
cp -r ~/indraa-pocketbase/pb_hooks /tmp/pbtest/
cp ~/indraa-pocketbase/pb_migrations/* /tmp/pbtest/pb_migrations/
cd /tmp/pbtest
(./pocketbase serve --http=127.0.0.1:8199 --hooksPool=4 > /tmp/pbtest.log 2>&1 &); sleep 8
curl -s http://127.0.0.1:8199/ib/health; echo
bash ~/indraa-pocketbase/scripts/smoke-test.sh http://127.0.0.1:8199
pkill -f 'pocketbase serve --http=127.0.0.1:8199'
tail -20 /tmp/pbtest.log
```

Hasil yang benar: health `{"ok":true}`, smoke test sukses (register memberi token, pesanan tercatat **harga 5000** walau klien mengirim 1, endpoint admin membalas **403**, token ngawur menghasilkan `null`), dan log tanpa kata `error`. Kalau ada galat, **berhenti di sini** dan kirim keluarannya. PocketBase asli belum tersentuh.

## Langkah 4: Pasang ke PocketBase asli

```bash
sudo cp -r ~/indraa-pocketbase/pb_hooks /opt/pocketbase-joki/
sudo cp ~/indraa-pocketbase/pb_migrations/* /opt/pocketbase-joki/pb_migrations/
sudo chown -R apptimely:apptimely /opt/pocketbase-joki
sudo systemctl edit pocketbase-joki
```

Di editor, tempel isi `deploy/pocketbase-joki.override.conf`, ganti `ALAMAT_FRONTEND` dan `ALAMAT_API`, lalu simpan. Setelah itu:

```bash
sudo systemctl restart pocketbase-joki
sudo systemctl status pocketbase-joki         # harus active (running)
curl http://127.0.0.1:8110/ib/health          # harus {"ok":true}
journalctl -u pocketbase-joki -n 30           # migrasi tanpa galat
```

## Langkah 5: Buat alamat API (HTTPS)

Buat subdomain ALAMAT_API dengan cara yang sama seperti `api.apptimely.my.id`, tetapi tujuannya **`http://127.0.0.1:8110`**. Browser menolak halaman HTTPS yang memanggil API HTTP, jadi alamat ini wajib HTTPS.

Tes dari HP atau komputer: buka `ALAMAT_API/ib/health`, harus muncul `{"ok":true}`. Jangan lanjut sebelum ini berhasil.

Jika subdomain langsung menuju 8110, panel admin `/_/` ikut terbuka ke internet. Pakai password superuser yang kuat, atau pasang `deploy/nginx-api-only.conf` (petunjuk di dalam file itu) dan arahkan subdomain ke `127.0.0.1:8093`.

## Langkah 6: Superuser, keamanan, dan akun lama

Kalau Anda sudah bisa masuk ke panel `ALAMAT_API/_/`, lewati pembuatan superuser. Kalau belum:

```bash
cd /opt/pocketbase-joki
sudo -u apptimely ./pocketbase superuser create EMAIL_ANDA@contoh.com 'PasswordYangKuat'
```

Jangan pakai `upsert` dengan email yang sudah ada karena itu mengganti passwordnya.

Di panel:

1. **Settings -> Application -> Rate limiting**: aktifkan, tambah aturan label `/ib/auth/` (mis. 10 permintaan per 60 detik).
2. **Settings -> Backups**: jadwal harian, simpan 7 salinan.
3. **Collections -> users**: akun lama yang sudah ada tidak punya `username` dan `ingame`. Kalau itu akun Anda, klik akunnya, isi `username`, `ingame`, ubah `role` menjadi `admin`, lalu simpan. Anda bisa langsung masuk di website dengan email dan password lama akun itu. Kalau lupa passwordnya, atur ulang password-nya di sini.

## Langkah 7: Build frontend

Di komputer, dari dalam folder `indraa-store`:

```bash
npm install
npm run set-api -- ALAMAT_API
npm run build
```

`set-api` mengisi alamat API di tiga tempat sekaligus (`src/core/config.ts`, `index.html`, `vercel.json`). Tulis ALAMAT_API lengkap dengan `https://`, tanpa garis miring di akhir dan tanpa `/ib`. Contoh: `npm run set-api -- https://api-toko.tokomu.com`. Setelah build, folder `dist` akan muncul.

## Langkah 8: Unggah ke hosting

1. Buka File Manager hosting (atau FTP), masuk ke `public_html` (atau folder domain Anda).
2. Hapus file website lama di situ jika ada.
3. Unggah **isi** folder `dist/` (bukan folder `dist`-nya): `index.html`, folder `assets`, dan file logo.
4. Buka ALAMAT_FRONTEND, tekan Ctrl+F5.

Jangan unggah `node_modules`, folder `src`, atau apa pun dari `indraa-pocketbase`. Kode backend tidak boleh ada di hosting publik.

## Langkah 9: Jadikan akun Anda admin

Server sengaja tidak memberi admin otomatis berdasarkan email, supaya orang lain tidak bisa mengambil alih dengan mendaftar duluan.

Jika Anda sudah memakai akun lama di Langkah 6, cukup masuk di website; menu **Admin** muncul. Jika belum:

1. Di website, **daftar** seperti pengguna biasa.
2. Buka `ALAMAT_API/_/` -> koleksi **users** -> klik akun Anda -> ubah `role` menjadi `admin` -> simpan.
3. Di website, keluar lalu masuk lagi. Menu **Admin** muncul.

## Langkah 10: Cek terakhir

Daftar dan login, tambah layanan ke keranjang lalu checkout, lihat Pesanan Saya, buka panel Admin, unggah foto saat menambah akun, lalu coba reservasi akun dengan akun pengguna biasa.

## Yang dijamin server

- Harga dan nama layanan pesanan dihitung server dari katalog + harga yang diubah admin; nilai dari browser diabaikan. Pesanan ditolak saat toko tutup atau stok buah habis.
- Kode pesanan `BJK-001, 002, ...` dibuat dalam satu transaksi, tanpa kode ganda.
- Reservasi akun atomik, kedaluwarsa 15 menit, maksimal 2 reservasi aktif per pengguna.
- Pengguna biasa hanya bisa membatalkan pesanan miliknya yang masih `pending`; sisanya khusus admin.
- Semua aturan API koleksi PocketBase dikunci; data hanya bisa diakses lewat route `/ib`.

## Perawatan

- Mengubah daftar layanan atau harga dasar di `services.ts`: dari folder `indraa-pocketbase` jalankan `node scripts/gen-catalog.mjs ../indraa-store/src/modules/services/data/services.ts`, salin `pb_hooks/catalog.js` ke `/opt/pocketbase-joki/pb_hooks/` di VM, lalu `sudo systemctl restart pocketbase-joki`. Harga yang diubah lewat panel admin toko tidak perlu langkah ini.
- Token login berlaku 7 hari. Logout hanya membuang token di browser; untuk memaksa semua perangkat keluar, ganti password akun itu.
- Mengubah alamat frontend: `sudo systemctl edit pocketbase-joki`, ubah `--origins`, lalu restart service.

## Jika ada masalah

| Gejala | Penyebab biasa |
|---|---|
| Konsol browser menulis `CORS` atau `blocked` | `--origins` tidak sama persis dengan ALAMAT_FRONTEND (termasuk `https://` dan `www`). Edit lewat `sudo systemctl edit pocketbase-joki`, lalu `sudo systemctl daemon-reload && sudo systemctl restart pocketbase-joki` |
| `Refused to connect` | Build dibuat sebelum `set-api` dijalankan. Jalankan `set-api`, build ulang, unggah ulang |
| `Koneksi database belum dikonfigurasi` | Hasil build lama masih di hosting. Unggah ulang isi `dist` dan Ctrl+F5 |
| Foto yang diunggah tidak tampil | `PUBLIC_URL` di file service kosong atau salah |
| `404` pada `/ib/...` | `pb_hooks` belum terbaca. Cek `journalctl -u pocketbase-joki` dan pastikan folder dimiliki user `apptimely` |
| Migrasi berhenti dengan pesan "Koleksi lama 'orders' berisi N data" | Ada data di `orders` lama. Jangan dipaksa; kirim pesannya ke saya |
| Migrasi gagal menambah field ke `users` | Tambah manual di panel: `username` (text), `ingame` (text), `role` (select: user, admin), lalu restart |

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

### Memasang update server
```bash
sudo cp upd/backend/pb_hooks/*.js /opt/pocketbase-joki/pb_hooks/
sudo cp upd/backend/pb_migrations/1760000006_promo_featured.js /opt/pocketbase-joki/pb_migrations/
sudo chown -R apptimely:apptimely /opt/pocketbase-joki/pb_hooks /opt/pocketbase-joki/pb_migrations
sudo systemctl restart pocketbase-joki
sudo journalctl -u pocketbase-joki -n 30 --no-pager
curl -s https://api.indraastore.my.id/ib/promo/featured; echo     # harus {"promo":null} bila belum ada promo yang dicentang
```

### Pengecekan otomatis (GitHub Actions)
Berkas `.github/workflows/check.yml` menjalankan pengecekan tipe + build frontend dan pengecekan sintaks file server tiap push ke `main` dan tiap pull request. Hasilnya terlihat di tab **Actions** dan sebagai tanda centang/silang di commit. Tidak perlu pengaturan tambahan.
