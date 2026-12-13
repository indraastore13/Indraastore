# Aplikasi Android + notifikasi pesanan masuk (FCM)

Website dibungkus Capacitor menjadi APK (folder `frontend/android`). Server mengirim push lewat service kecil
`fcm-sender-indraa` di VM, jadi tidak ada kunci rahasia di APK.

**Siapa dapat apa**
- Admin: pesanan baru, pesanan dibatalkan pembeli, pengajuan jual akun baru. Ketuk notifikasi membuka panel admin.
- Pembeli: pesanan diproses / selesai / dibatalkan, pengajuan jual akun disetujui / ditolak. Ketuk membuka halaman terkait.
- Isi notifikasi tidak pernah memuat data akun joki (username/password/backup code).
- Push hanya sampai ke aplikasi Android. Email notifikasi yang sudah ada tetap jalan seperti biasa.

## 1. Firebase (sekali saja)
1. Firebase console > project yang SAMA dengan yang dipakai TimeLy (kunci `fcm-key.json` TimeLy bisa dipakai ulang).
2. Project settings > Add app > Android. Package name: `id.my.indraastore.app`. Unduh `google-services.json`.
3. Taruh di `frontend/android/app/google-services.json`.

Ingin terpisah dari TimeLy? Buat project Firebase baru, lalu pakai service account (`fcm-key.json`) milik project itu di langkah 2.

## 2. VM: pasang fcm-sender-indraa
```bash
cd ~/indraa-store/backend/fcm-sender
mkdir -p secrets
cp /LOKASI/TimeLy/fcm-sender/secrets/fcm-key.json secrets/fcm-key.json   # kunci service account yang sama
cp .env.example .env && nano .env      # isi SENDER_SECRET (buat: openssl rand -hex 24)
docker compose up -d --build
curl http://127.0.0.1:8788/health      # harus { "ok": true, ... }
```
Service ini terpisah dari `fcm-sender` TimeLy (port 8787); TimeLy tidak disentuh. Tambahan memori sekitar 30-40 MB.

## 3. VM: perbarui PocketBase toko
```bash
cd ~/indraa-store && git pull
sudo cp backend/pb_hooks/*.js /opt/pocketbase-joki/pb_hooks/
sudo cp backend/pb_migrations/*.js /opt/pocketbase-joki/pb_migrations/    # baru: 1760000009_push_devices.js
sudo chown -R apptimely:apptimely /opt/pocketbase-joki
sudo systemctl edit pocketbase-joki
```
Di editor tambahkan dua hal (lihat `backend/deploy/pocketbase-joki.override.conf`):
1. `Environment=INDRAA_FCM_SECRET=<SENDER_SECRET yang sama dengan .env di atas>`
2. Pada baris `ExecStart`, tambahkan `https://localhost` ke `--origins`, contoh:
   `--origins=https://indraastore.my.id,https://www.indraastore.my.id,https://localhost`

**Poin 2 wajib.** Aplikasi Android mengakses API dari asal `https://localhost`. Tanpa itu login dan semua permintaan
dari APK ditolak browser-engine (CORS), padahal website biasa tetap normal. Cek `systemctl cat pocketbase-joki` untuk
melihat isi `--origins` yang sebenarnya di server Anda.

```bash
sudo systemctl restart pocketbase-joki
curl http://127.0.0.1:8110/ib/health
```

## 4. Membangun APK
Butuh Node 22+, Android Studio (atau JDK 21 + Android SDK).
```bash
cd frontend
npm install
npm run set-api -- https://api.indraastore.my.id
npm run build
npx cap sync android
npx cap open android        # Android Studio: Build > Build APK(s)
```
Tanpa Android Studio: `cd android && ./gradlew assembleDebug` (hasil di `android/app/build/outputs/apk/debug/`).
Untuk dibagikan/dirilis, buat APK release bertanda tangan (keystore). Simpan keystore di luar Git dan cadangkan; jika hilang,
pembaruan aplikasi tidak bisa dipasang di atas versi lama.

Setiap kali website berubah dan ingin masuk APK: ulangi `npm run build` + `npx cap sync android` lalu bangun ulang.
Versi APK dinaikkan di `android/app/build.gradle` (`versionCode`).

## 5. Uji
1. Pasang APK, login sebagai admin, izinkan notifikasi.
2. Dari website/akun lain, buat pesanan. Admin harus menerima "Pesanan baru".
3. Ubah status di panel admin. Akun pembeli (yang login di APK) menerima "Pesanan sedang diproses" dst.

Bila tidak muncul:
- `docker logs fcm-sender-indraa` : ada baris `send ... ok`? `gagal {"..."}` berisi alasan dari FCM.
- Dashboard PocketBase > koleksi `devices` : ada token untuk akun admin? (kosong = izin notifikasi ditolak atau CORS belum diubah).
- Dashboard PocketBase > Logs : cari "push:".
- HP Xiaomi/Oppo/Vivo/Realme: aktifkan Autostart dan set baterai "tanpa batasan", kalau tidak notifikasi tidak masuk saat aplikasi digeser dari recent.

## Catatan teknis
- Token FCM disimpan di koleksi `devices` (terkunci; hanya lewat `/ib/push/register` dan `/ib/push/unregister`), maks. 10 perangkat per akun.
  Token yang dilaporkan mati oleh FCM dihapus otomatis. Keluar akun di aplikasi mencabut token perangkat itu.
- Push gagal (sender mati, FCM bermasalah) tidak pernah menggagalkan pesanan; hanya dicatat di log.
- Channel notifikasi `indraa_orders` dibuat di `MainActivity.java`. Nilainya harus sama dengan `FCM_CHANNEL_ID` di
  `backend/fcm-sender/docker-compose.yml` dan meta-data di `AndroidManifest.xml`.
- `backend/fcm-sender/server.mjs` adalah salinan tanpa perubahan dari milik TimeLy.

## 6. Menayangkan APK di website (tombol Download)
Website punya halaman `/aplikasi` dan banner di beranda yang mengunduh APK. Setiap kali merilis versi baru:
1. Naikkan `versionCode` (dan `versionName`) di `android/app/build.gradle`, lalu bangun APK release bertanda tangan (bagian 4).
2. Salin hasilnya ke `frontend/public/downloads/indraa-store.apk` (menimpa yang lama).
3. `cd frontend && npm run apk-info` : menghitung versi, ukuran, dan SHA-256, lalu menulis `src/core/appRelease.ts`.
4. `npm run build` dan deploy website seperti biasa.

Catatan:
- Banner dan link footer otomatis disembunyikan saat website dibuka di dalam aplikasinya sendiri.
- Hosting Cloudflare Pages membatasi 25 MB per file; APK saat ini sekitar 6 MB. Bila nanti membesar atau ingin repo tetap ramping,
  taruh APK di GitHub Releases dan ganti `APP_APK_URL` di `src/core/config.ts` dengan alamat unduhannya.
- Header khusus folder `/downloads/` ada di `public/_headers` (Cloudflare) dan `vercel.json`.

## 7. Versi aplikasi dan notifikasi update (GitHub + PocketBase)
Aplikasi membaca versinya sendiri (`versionName` dan `versionCode` dari `android/app/build.gradle`, lewat plugin `@capacitor/app`) dan
menampilkannya di Profil (beserta tombol "Cek pembaruan") serta di footer beranda. Saat dibuka, aplikasi bertanya ke
`GET /ib/app/version?v=<versionName>`; server membalas putusan (`update` / `force`) dari rilis terbaru di GitHub, lalu aplikasi
menampilkan dialog "Versi baru tersedia" (tombol Nanti menyembunyikannya 24 jam untuk versi itu). Pembandingan versi hanya ada di server.

Alur data: GitHub Releases -> cron `indraaAppRelease` di PocketBase (tiap 10 menit) -> koleksi `app_release` -> `/ib/app/version` -> aplikasi.
Pengguna tidak pernah memanggil GitHub, jadi batas permintaan GitHub tidak terpengaruh jumlah pengguna.

### Pasang sekali (urutan penting: server dulu, baru APK)
1. Salin `backend/pb_migrations/1760000016_app_release.js`, `backend/pb_hooks/appversion.js`, dan `appversion.pb.js` ke VM dengan cara di
   `docs/PANDUAN-awal.md` (stop, salin, start). Migrasi membuat koleksi `app_release`.
2. Tambahkan satu baris ke `/etc/indraa/pocketbase.env` (contohnya di `backend/deploy/pocketbase-joki.env.example`):
   `INDRAA_GITHUB_REPO=indraastore13/Indraastore`, lalu `sudo systemctl restart pocketbase-joki`.
   **Repo harus publik**; kalau privat, GitHub membalas 404 dan file APK di rilis tidak bisa diunduh pengguna.
3. Bangun APK baru (bagian 4). Ini versi PERTAMA yang punya pengecekan update: APK lama tidak punya kodenya, jadi pengguna APK lama
   tidak akan mendapat dialog dan harus memasang versi ini secara manual sekali (lewat halaman /aplikasi di website).

### Setiap rilis baru
1. Naikkan `versionName` (dan `versionCode`) di `android/app/build.gradle`, bangun APK release bertanda tangan.
2. GitHub > Releases > Draft a new release. **Tag = versionName dengan awalan v** (versionName `1.1` -> tag `v1.1`).
   Tulis catatan rilis singkat dalam teks biasa (tampil apa adanya di dialog, maks. 2000 karakter), lampirkan file `.apk`, lalu Publish.
   Jangan centang "pre-release" (diabaikan) dan jangan biarkan draft (diabaikan).
3. Maksimal 10 menit kemudian pengguna mendapat dialog. Mau langsung: dashboard PocketBase > Settings > Crons > `indraaAppRelease` > Run.
4. Perbarui juga file di website (bagian 6) bila halaman /aplikasi ingin menampilkan versi yang sama.

### Update wajib
Dashboard PocketBase > Collections > `app_release` > baris `main` > isi `minVersion` (mis. `1.1`). Aplikasi dengan versi di bawahnya
mendapat dialog yang tidak bisa ditutup. Kosongkan untuk mematikan.

### Bila dialog tidak muncul
- `curl https://api.indraastore.my.id/ib/app/version?v=0.1` : `latest` kosong = cron belum berhasil membaca GitHub (cek log PocketBase,
  cari "appversion:"; tag harus berbentuk angka seperti `v1.1`; rilis harus publik, bukan draft/pre-release).
- `latest` terisi tapi `update:false` = versi aplikasi sama atau lebih baru dari rilis.
- `url` kosong = rilis tidak punya lampiran `.apk` dari github.com; tombol Update lalu membuka halaman /aplikasi di website.

## Satu sumber APK: GitHub Releases

Halaman `/aplikasi` di website membaca rilis terbaru dari GitHub lewat server (`GET /ib/app/version` tanpa parameter `v`), jadi versi, ukuran, SHA-256, dan tombol Download otomatis mengikuti rilis GitHub (paling lama 10 menit setelah rilis terbit). Aplikasi memakai sumber yang sama untuk dialog update. Berkas `public/downloads/indraa-store.apk` dan `appRelease.ts` hanya cadangan bila GitHub belum punya rilis atau tidak terjangkau.

Urutan merilis versi baru: naikkan `versionCode`/`versionName`, bangun APK bertanda tangan, buat rilis GitHub bertag `v<versionName>` dengan APK terlampir. Selesai; website tidak perlu dibangun ulang. Server perlu migrasi `1760000017_app_release_file.js` agar ukuran dan SHA-256 tersimpan.
