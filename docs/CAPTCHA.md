# CAPTCHA (Cloudflare Turnstile)

Melindungi tiga endpoint yang sering ditembak bot: **daftar**, **masuk**, dan **lupa password**.
Di sisi pengguna kotaknya hampir tidak terlihat: Cloudflare hanya menampilkan tantangan bila curiga.

| Bagian | File |
|---|---|
| Verifikasi di server | `backend/pb_hooks/captcha.js` (dipanggil dari `indraa.pb.js` dan `auth_otp.pb.js`) |
| Widget di web + APK | `frontend/src/shared/components/Turnstile.tsx` |
| Site key | `frontend/src/core/config.ts` -> `TURNSTILE_SITE_KEY` |
| Secret key | environment `INDRAA_TURNSTILE_SECRET` di service `pocketbase-joki` (BUKAN di GitHub) |

Kirim ulang kode verifikasi pendaftaran tidak butuh CAPTCHA sendiri: endpoint itu hanya bisa dipakai pemegang `ticket` dari pendaftaran yang sudah lolos CAPTCHA.

## Memasang (urutan penting)

1. **Buat widget.** Dashboard Cloudflare > Turnstile > Add widget. Mode **Managed**.
   Hostname: `indraastore.my.id`, `www.indraastore.my.id`, dan **`localhost`** (aplikasi Android berjalan dari `https://localhost`).
   Salin **Site key** dan **Secret key**.
2. **Pasang kode server** (folder `pb_hooks`), tetapi **jangan isi secret dulu**. Tanpa secret, CAPTCHA mati di server dan semuanya berjalan seperti biasa.
3. **Frontend.** Isi `TURNSTILE_SITE_KEY` di `config.ts`, lalu `npm run build` dan unggah ke Cloudflare Pages.
4. **Aplikasi Android.** `npm run build`, `npx cap sync android`, build APK baru, lalu bagikan ke pengguna.
5. **Nyalakan di server (paling akhir).** `sudo systemctl edit pocketbase-joki`, tambahkan:
   ```
   [Service]
   Environment=INDRAA_TURNSTILE_SECRET=SECRET_KEY_ANDA
   ```
   lalu `sudo systemctl restart pocketbase-joki`.

> **APK lama akan ditolak** begitu secret diisi: versi lama tidak mengirim token, jadi pengguna yang belum memperbarui tidak bisa masuk, daftar, atau reset password. Isi secret setelah APK baru tersebar, atau terima bahwa pengguna APK lama perlu memperbarui.

## Cek cepat setelah menyala

```bash
curl -s -X POST https://api.indraastore.my.id/ib/auth/login \
  -H 'Content-Type: application/json' -d '{"email":"a@b.co","password":"x"}'
# harus: {"captcha":true,"error":"Verifikasi keamanan gagal..."}
```
Lalu coba masuk lewat website dan aplikasi seperti biasa.

## Perilaku yang perlu diketahui

- **Token sekali pakai.** Frontend meminta token baru setelah setiap percobaan, jadi tombol sempat bertuliskan "Memeriksa keamanan..." sebentar.
- **Cloudflare tak terjangkau dari server:** permintaan *diloloskan* dan tercatat di log (`captcha: siteverify ...`). Penyerang tidak bisa memicu keadaan ini, dan gangguan jaringan VM tidak mengunci semua pengguna.
- **Secret salah:** semua percobaan ditolak dan log berisi `captcha: secret Turnstile ditolak`. Cek `journalctl -u pocketbase-joki`.
- **Mematikan lagi:** hapus baris `INDRAA_TURNSTILE_SECRET` lalu restart. (Untuk mematikan tampilan widget, kosongkan `TURNSTILE_SITE_KEY` dan build ulang.)
- **Uji di komputer sendiri:** Cloudflare menyediakan kunci uji. Site key `1x00000000000000000000AA` dengan secret `1x0000000000000000000000000000000AA` selalu lolos; secret `2x0000000000000000000000000000000AA` selalu gagal.
