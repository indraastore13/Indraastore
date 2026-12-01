# Keamanan Indraa Store

Dokumen ini dibuat dari audit keamanan kode (frontend, backend PocketBase, konfigurasi, Android). Isinya tiga bagian:
1. apa yang sudah diperbaiki di kode,
2. apa yang **harus Anda cek atau atur sendiri** (tidak bisa dilihat dari kode),
3. risiko yang masih tersisa dan sengaja diterima.

## 1. Yang sudah baik sejak awal (tidak diubah)

- Harga dan nama layanan pesanan dihitung server, bukan dari browser. Transaksi mengunci kode pesanan, kuota promo, dan reservasi akun.
- Data akses akun joki dienkripsi AES-GCM di database, hanya terbuka untuk admin, dihapus otomatis setelah pesanan selesai, dan tidak pernah masuk log.
- Password di-hash bcrypt oleh PocketBase. Login punya batas gagal per email, kode email memakai hash, masa berlaku, dan batas percobaan.
- Semua aturan API koleksi PocketBase dikunci (null), kecuali berkas foto di koleksi `uploads` yang memang publik; data lainnya hanya lewat route `/ib` yang memeriksa izin satu per satu.
- Tidak ada pemakaian `innerHTML`, `dangerouslySetInnerHTML`, `eval`, atau pengalihan ke alamat dari pengguna di frontend. Teks di email di-escape. Tautan keluar memakai `noopener`.
- Tidak ada rahasia di repo atau riwayat Git (hanya contoh bertanda GANTI_DENGAN_...). Keystore Android tidak ikut Git.
- Header keamanan (HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy) dan CSP sudah dipasang.

## 2. Yang diperbaiki di patch ini

| # | Celah | Tingkat | Perbaikan |
|---|---|---|---|
| 1 | URL foto testimoni dan pengajuan hanya dicek "mengandung /api/files/uploads/", jadi alamat luar seperti `https://situs-lain.com/x?/api/files/uploads/` lolos. Dipakai untuk melacak IP pengunjung dan admin, atau menampilkan gambar liar | Sedang | Hanya path unggahan toko sendiri (atau `PUBLIC_URL` + path itu) yang diterima (`isOwnUpload` di `lib.js`) |
| 2 | Tidak ada batas laju pada cek kode promo (tebak kode), pembuatan pesanan (banjir email dan push ke admin), reservasi, ganti password (tebak password lama dari sesi tercuri), update data akun, dan push | Sedang | Pembatas laju per pengguna (`ratelimit.js`, tabel `rate_limits`); batas unggahan harian |
| 3 | Satu pengguna bisa menahan akun incaran selamanya (reservasi, tunggu 15 menit, reservasi lagi) | Sedang | Maksimal 2 reservasi akun yang sama per pengguna dalam 6 jam |
| 4 | Email login admin ada di bundel JavaScript publik (`ADMIN_EMAILS`, tidak dipakai) | Sedang | Dihapus. Pertimbangkan juga mengganti email admin (lihat bagian 3) |
| 5 | CAPTCHA "gagal-terbuka" untuk semua balasan non-200 dari Cloudflare | Rendah-sedang | Hanya gangguan Cloudflare (5xx atau tidak terjangkau) yang dilewatkan; 4xx ditolak |
| 6 | Username bisa meniru pengelola ("Admin Indraa", "Official") | Rendah | Pengguna biasa tidak bisa memakai username yang memuat admin, indraa, official, staff, moderator |
| 7 | CSP hanya lewat `<meta>` (tidak mendukung `frame-ancestors` dan `form-action`) | Rendah | CSP juga dipasang sebagai header HTTP di `public/_headers` (diisi `npm run set-api`) |
| 8 | Workflow GitHub tanpa `permissions` | Rendah | `contents: read` |
| 9 | Tidak ada pemantauan pustaka rentan | Rendah | `.github/dependabot.yml` |
| 10 | Rahasia (kunci enkripsi, secret push, secret CAPTCHA) di drop-in systemd yang bisa dibaca semua pengguna VM dan tampil di `systemctl cat` | Sedang-tinggi | Contoh baru memakai `EnvironmentFile` (root, mode 600), plus pembatasan proses systemd (langkah 3.2) |
| 11 | Contoh konfigurasi Nginx belum membatasi laju per IP dan belum mengamankan berkas unggahan | Rendah-sedang | `backend/deploy/nginx-api-only.conf` yang baru (batas per IP, header untuk `/api/files/`, IP asli lewat `CF-Connecting-IP`) |
| 12 | Tidak ada pemeriksaan otomatis bahwa panel admin PocketBase tertutup dari internet | Tinggi bila terbuka | `smoke-test.sh` pada alamat https memeriksa `/_/` dan login superuser |

## 3. Yang harus Anda cek atau atur sendiri

Urutan menurut dampak. Bagian ini penting karena celah terbesar biasanya ada di konfigurasi, bukan di kode.

### 3.1 Panel admin PocketBase tidak boleh terbuka dari internet (PRIORITAS 1)

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://api.indraastore.my.id/_/
curl -s -o /dev/null -w "%{http_code}\n" -X POST https://api.indraastore.my.id/api/collections/_superusers/auth-with-password -H "Content-Type: application/json" -d '{"identity":"a@b.co","password":"x"}'
```

Keduanya harus **bukan** 200 atau 400 (idealnya 404). Kalau 200 atau 400, panel superuser dan tebakan password-nya terjangkau dari internet. Perbaikannya: arahkan domain API lewat Nginx yang hanya meneruskan `/ib/` dan `/api/files/` (`backend/deploy/nginx-api-only.conf`, langkah di bagian 4). `smoke-test.sh https://api.indraastore.my.id` melakukan dua pemeriksaan ini otomatis.

Cek juga port di VM: `ss -ltnp | grep -E "8110|8093|8111"`. Semuanya harus `127.0.0.1:...`, bukan `0.0.0.0:...`.

### 3.2 Pindahkan rahasia keluar dari drop-in systemd

Cek dulu apakah rahasia masih terbaca semua orang di VM:

```bash
ls -l /etc/systemd/system/pocketbase-joki.service.d/
sudo systemctl cat pocketbase-joki | grep -E "INDRAA_"
```

Kalau nilai `INDRAA_CRED_KEY`, `INDRAA_FCM_SECRET`, atau `INDRAA_TURNSTILE_SECRET` tampil di sana, pindahkan:

```bash
sudo mkdir -p /etc/indraa && sudo chmod 700 /etc/indraa
sudo nano /etc/indraa/pocketbase.env      # isi 3 baris NAMA=NILAI, salin nilainya PERSIS dari drop-in lama
sudo chown root:root /etc/indraa/pocketbase.env && sudo chmod 600 /etc/indraa/pocketbase.env
sudo systemctl edit pocketbase-joki
```

Di editor: hapus tiga baris `Environment=INDRAA_...=...`, lalu tambahkan `EnvironmentFile=/etc/indraa/pocketbase.env` (isi lengkap contoh ada di `backend/deploy/pocketbase-joki.override.conf`). Simpan, lalu:

```bash
sudo systemctl daemon-reload
sudo systemctl restart pocketbase-joki
sleep 8
bash ~/update/scripts/smoke-test.sh http://127.0.0.1:8110    # harus 0 gagal, dan CAPTCHA tetap MENYALA
```

**`INDRAA_CRED_KEY` harus sama persis.** Kalau berubah, data akses akun yang sedang tersimpan tidak bisa dibaca lagi (pelanggan perlu mengisi ulang). Simpan salinan kunci di tempat terpisah dari backup database (mis. pengelola password).

Pastikan juga `Environment=PUBLIC_URL=https://api.indraastore.my.id` terisi (tanpa garis miring di akhir). Itu dipakai untuk memeriksa URL foto.

Setelah service berjalan, pembatasan proses systemd (baris `NoNewPrivileges` sampai `LockPersonality`) bisa diperiksa dengan `systemd-analyze security pocketbase-joki`. Kalau service gagal berjalan karenanya, hapus baris pembatas itu satu per satu.

### 3.3 Pengaturan di panel PocketBase (`/_/`, buka lewat `http://127.0.0.1:8110/_/` dari VM atau terowongan SSH)

1. **Settings > Application**: aktifkan **Rate limiting** (aturan `POST /ib/auth/login` kira-kira 10 per 60 detik sudah dianjurkan di PANDUAN). Isi **User IP proxy headers** dengan `X-Forwarded-For` jika memakai `nginx-api-only.conf` (Nginx meneruskan IP asli ke header itu). Tanpa ini, semua pengunjung tampak berasal dari satu IP dan batas laju tidak bermakna.
2. **Superuser**: password panjang dan unik. Bila di Collections > `_superusers` tersedia opsi MFA/OTP, aktifkan (butuh SMTP aktif). Superuser yang bocor berarti semua data bocor.
3. **Settings > Backups**: jadwal harian dan simpan salinannya juga di luar VM. Backup berisi hash password dan email pelanggan, jadi simpan terenkripsi.
4. **Auth duration** koleksi `users`: semakin pendek semakin kecil dampak token tercuri. Kalau sekarang lebih dari 7 hari, turunkan (1 sampai 7 hari cukup untuk toko).

### 3.4 Firebase lama (sisa sebelum migrasi ke PocketBase)

Proyek Firebase `indraastore-f52d7` masih terhubung karena notifikasi push (FCM) memakainya, jadi **jangan dihapus**. Tapi layanan lamanya mungkin masih menyala dengan aturan longgar. Di Firebase Console:

- **Firestore Database** dan **Storage**: kalau tidak dipakai lagi, ubah aturan menjadi tolak semua (`allow read, write: if false;`). Kalau masih ada data pelanggan lama, ekspor dulu.
- **Authentication**: matikan semua metode masuk yang tidak dipakai.
- **Google Cloud Console > APIs & Services > Credentials**: batasi API key Android (`AIza...` di `google-services.json`) ke paket `id.my.indraastore.app` dan sidik jari SHA-1 keystore Anda. Key itu memang publik di dalam APK, jadi pembatasan inilah yang melindunginya.
- Berkas akun layanan (service account) untuk `fcm-sender` tetap rahasia dan jangan masuk Git.

### 3.5 Cloudflare

- **Turnstile**: di widget, batasi *Hostname* ke domain toko saja (`indraastore.my.id` dan `www`).
- **SSL/TLS**: mode *Full (strict)*, aktifkan *Always Use HTTPS*, versi TLS minimum 1.2.
- **Security > WAF > Rate limiting rules**: satu aturan untuk `api.indraastore.my.id` jalur `/ib/auth/` (mis. 20 permintaan per menit per IP) sudah melapisi batas di PocketBase dan Nginx.
- Aktifkan **Bot Fight Mode**. Aktifkan verifikasi dua langkah di akun Cloudflare.

### 3.6 VM dan akun

- SSH: `sudo sshd -T | grep -E "passwordauthentication|permitrootlogin"`. Idealnya `passwordauthentication no` dan `permitrootlogin no` **setelah** login dengan kunci SSH Anda terbukti berjalan (jangan kunci diri sendiri).
- Firewall: `sudo ufw status`. Karena akses publik lewat Cloudflare Tunnel, tidak ada port masuk yang perlu dibuka selain SSH dari jaringan Anda.
- Pembaruan otomatis: `sudo apt install unattended-upgrades`.
- Salinan database dan hasil `cp -r pb_data` di folder home berisi data pelanggan: `sudo chmod -R go-rwx ~/pb_data_cadangan_* ~/backup-data-joki.db` dan hapus salinan lama yang tidak perlu.
- Gmail pengirim (`indraastore70`) dan Gmail admin (`indraastore13`): aktifkan verifikasi dua langkah. SMTP sebaiknya memakai App Password.
- GitHub: aktifkan 2FA, *Secret scanning* dan *Dependabot alerts* (Settings > Code security), dan proteksi branch `main`.
- Akun admin toko: password panjang dan unik. Karena email admin pernah tampil di bundel publik versi lama, pertimbangkan memakai email admin yang baru (ubah lewat panel PocketBase).

## 4. Memasang Nginx pembatas (bila belum)

1. Kirim dari komputer: `scp backend/deploy/nginx-api-only.conf apptimely@192.168.1.200:~/update/`. Di VM: `sudo cp ~/update/nginx-api-only.conf /etc/nginx/conf.d/indraa-api.conf` (atau gabungkan dengan file Nginx yang sudah Anda pakai; berkas contoh memakai port 8093 dan blok `map`/`limit_req_zone` harus berada di tingkat `http`, yang otomatis terpenuhi di `conf.d`).
2. `sudo nginx -t` lalu `sudo systemctl reload nginx`.
3. Arahkan tunnel Cloudflare ke `http://127.0.0.1:8093` (bukan 8110).
4. Jalankan `bash ~/update/scripts/smoke-test.sh https://api.indraastore.my.id`; semua harus lolos, termasuk dua pemeriksaan keterbukaan panel.

Kalau Anda sudah memakai gerbang Nginx lain, cukup salin bagian `map`, `limit_req_zone`, `limit_req`, dan `add_header` ke konfigurasi itu.

## 5. Risiko yang masih tersisa (diterima atau butuh keputusan Anda)

- **Token login di localStorage browser.** Bila ada celah XSS, token bisa dicuri. CSP yang ketat dan tidak adanya `innerHTML` menurunkan risikonya, tapi tidak nol. Auth duration pendek memperkecil dampak.
- **Admin bisa melihat password akun pelanggan.** Itu inti layanan joki. Satu akun admin yang diretas berarti semua data akses yang aktif terbuka. Mitigasi: password kuat dan unik, 2FA di email, panel Aktivitas mencatat setiap pembukaan data, data dihapus otomatis setelah pesanan selesai. Peningkatan berikutnya (butuh perubahan APK): minta password admin lagi sebelum menampilkan data akses.
- **Kunci enkripsi satu untuk semua.** Berada di server; siapa pun dengan akses root VM bisa mengambilnya. Karena itu akses VM harus ketat (3.6).
- **Email terdaftar bisa ditebak** lewat pesan "Email sudah terdaftar." saat daftar, dan sedikit lewat perbedaan waktu respons. Ini kompromi umum agar pengguna tahu harus login; CAPTCHA dan batas laju membatasi penyalahgunaannya.
- **Login dikunci 15 menit setelah 5 kali gagal per email.** Penyerang yang melewati CAPTCHA bisa mengunci akun korban (termasuk admin) berulang kali. Dampaknya hanya gangguan, bukan pembobolan.
- **Kuota email global 60 per jam** untuk kode verifikasi bisa dihabiskan penyerang (menghalangi pendaftaran sementara). Batas laju Nginx dan Cloudflare memperkecil kemungkinannya.
- **APK tidak diobfuscate** (`minifyEnabled false`). Isi aplikasi sama dengan situs publik, jadi dampaknya kecil.

## 6. Jika ada kebocoran

- **Token pengguna tercuri:** ganti password pengguna itu (token lama otomatis mati), atau blokir dari panel Pengguna.
- **Akun admin dicurigai bocor:** ganti password lewat panel PocketBase, periksa panel **Aktivitas**, dan ganti password semua pelanggan yang datanya sempat dibuka bila perlu.
- **`INDRAA_CRED_KEY` bocor:** data akses yang sedang tersimpan harus dianggap terbuka. Hapus data akses aktif lewat panel PocketBase (koleksi `order_creds`), ganti kunci, dan minta pelanggan mengisi ulang. Beri tahu pelanggan agar mengganti password game mereka.
- **Secret Turnstile atau FCM bocor:** buat yang baru di dasbornya, ganti di `/etc/indraa/pocketbase.env`, lalu `sudo systemctl restart pocketbase-joki`.
- **Backup bocor:** anggap semua email dan hash password pelanggan terbuka; paksa reset password dan ganti kunci enkripsi.
