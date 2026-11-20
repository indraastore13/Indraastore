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
