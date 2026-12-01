#!/usr/bin/env bash
# Smoke test server Indraa Store (PocketBase + pb_hooks). Hanya butuh bash dan curl.
#
# Pemakaian:
#   bash backend/scripts/smoke-test.sh http://127.0.0.1:8110
#   bash backend/scripts/smoke-test.sh https://api.indraastore.my.id
#
# BAGIAN 1 (selalu jalan, AMAN untuk server asli): hanya membaca atau mengirim permintaan yang pasti ditolak.
#   Tidak membuat akun, pesanan, atau email. Satu percobaan login dengan email palsu (dihitung ke batas
#   10 permintaan/60 detik dan batas gagal login untuk email palsu itu saja).
#
# BAGIAN 2 (opsional): ikut jalan bila SMOKE_EMAIL dan SMOKE_PASSWORD diisi dengan akun UJI yang sudah terverifikasi
#   dan BUKAN admin. Menguji izin pengguna biasa. Bila SMOKE_ORDER=1 juga, membuat SATU pesanan uji lalu
#   membatalkannya (kirim email ke admin; pakai di salinan uji saja, jangan di server asli).
#   CAPTCHA harus mati di server yang dites (INDRAA_TURNSTILE_SECRET kosong), kalau tidak bagian 2 dilewati.
#
#   SMOKE_EMAIL=uji@contoh.com SMOKE_PASSWORD='rahasia123' SMOKE_ORDER=1 bash backend/scripts/smoke-test.sh http://127.0.0.1:8199
#
# Kode keluar: 0 = semua lolos, 1 = ada yang gagal, 2 = salah pemakaian atau server tidak terjangkau.

set -u

BASE="${1:-}"
if [ -z "$BASE" ]; then
  echo "Pakai: bash backend/scripts/smoke-test.sh ALAMAT_SERVER   (mis. http://127.0.0.1:8110)" >&2
  exit 2
fi
BASE="${BASE%/}"
BASE="${BASE%/ib}"   # boleh ditulis dengan /ib di akhir

PASS=0
FAIL=0
SKIP=0
BODY=""
CODE=""

ok()   { PASS=$((PASS + 1)); printf '  [LOLOS]  %s\n' "$1"; }
bad()  { FAIL=$((FAIL + 1)); printf '  [GAGAL]  %s\n' "$1"; [ -n "${2:-}" ] && printf '           %s\n' "$2"; }
skip() { SKIP=$((SKIP + 1)); printf '  [LEWAT]  %s\n' "$1"; }

# req METODE JALUR [TOKEN] [DATA_JSON]  ->  mengisi $CODE dan $BODY
req() {
  local method="$1" path="$2" token="${3:-}" data="${4:-}"
  local args=(-sS -m 20 -o /tmp/smoke_body.$$ -w '%{http_code}' -X "$method" "$BASE$path")
  [ -n "$token" ] && args+=(-H "Authorization: Bearer $token")
  [ -n "$data" ] && args+=(-H 'Content-Type: application/json' --data "$data")
  CODE="$(curl "${args[@]}" 2>/tmp/smoke_err.$$)" || CODE="000"
  BODY="$(cat /tmp/smoke_body.$$ 2>/dev/null)"
}
cleanup() { rm -f /tmp/smoke_body.$$ /tmp/smoke_err.$$; }
trap cleanup EXIT

# expect_code NAMA KODE_YANG_DIHARAPKAN [KODE_ALTERNATIF ...]  (memakai $CODE terakhir)
expect_code() {
  local name="$1"; shift
  local want
  for want in "$@"; do
    if [ "$CODE" = "$want" ]; then ok "$name (HTTP $CODE)"; return 0; fi
  done
  bad "$name" "diharapkan HTTP $*, dapat $CODE. Isi: ${BODY:0:160}"
  return 1
}

echo "Smoke test: $BASE"
echo

# ---------------------------------------------------------------- BAGIAN 1
echo "Bagian 1: pemeriksaan tanpa akun"

req GET /ib/health
if [ "$CODE" = "000" ]; then
  echo "  Server tidak terjangkau: $(cat /tmp/smoke_err.$$ 2>/dev/null)" >&2
  echo "  Pastikan alamatnya benar dan service berjalan (journalctl -u pocketbase-joki -n 30 --no-pager)." >&2
  exit 2
fi
if [ "$CODE" = "200" ] && printf '%s' "$BODY" | grep -q '"ok":true'; then ok "health membalas {\"ok\":true}"; else bad "health" "HTTP $CODE, isi: ${BODY:0:160}"; fi

req GET /ib/services
if [ "$CODE" = "200" ] && printf '%s' "$BODY" | grep -q '^\[{'; then ok "daftar layanan publik tidak kosong"; else bad "daftar layanan publik" "HTTP $CODE, isi: ${BODY:0:160}"; fi
if printf '%s' "$BODY" | grep -q '"active":false'; then bad "layanan yang disembunyikan tidak boleh tampil di daftar publik"; else ok "daftar publik tidak memuat layanan tersembunyi"; fi

req GET /ib/settings
expect_code "pengaturan toko bisa dibaca publik" 200

req GET /ib/accounts
expect_code "daftar akun bisa dibaca publik" 200

req GET /ib/ads
if [ "$CODE" = "200" ] && printf '%s' "$BODY" | grep -q '"ads"'; then ok "iklan beranda membalas {\"ads\":[...]}"; else bad "iklan beranda" "HTTP $CODE, isi: ${BODY:0:160}"; fi

req GET /ib/auth/me
if [ "$CODE" = "200" ] && [ "$BODY" = "null" ]; then ok "/auth/me tanpa token membalas null"; else bad "/auth/me tanpa token" "HTTP $CODE, isi: ${BODY:0:160}"; fi

req GET /ib/auth/me "token.ngawur.sama.sekali"
if [ "$CODE" = "200" ] && [ "$BODY" = "null" ]; then ok "token ngawur membalas null"; else bad "token ngawur" "HTTP $CODE, isi: ${BODY:0:160}"; fi

# Endpoint yang butuh login atau admin harus menolak tamu dan token ngawur.
for target in "GET /ib/orders" "GET /ib/orders/mine" "GET /ib/users" "GET /ib/services?all=1" "GET /ib/promos" "GET /ib/offers" "GET /ib/admin/creds-status" "GET /ib/admin/logs" "PATCH /ib/users/abc/block"; do
  m="${target%% *}"; p="${target#* }"
  req "$m" "$p"
  expect_code "$m $p tanpa login ditolak" 401 403
  req "$m" "$p" "token.ngawur.sama.sekali"
  expect_code "$m $p dengan token ngawur ditolak" 401 403
done

req POST /ib/orders "" '{"items":[{"serviceId":1,"qty":1}],"ingame":"uji"}'
expect_code "membuat pesanan tanpa login ditolak" 401
req POST /ib/services "" '{"name":"x","price":1,"category":"joki"}'
expect_code "menambah layanan tanpa login ditolak" 401
req PATCH /ib/settings "" '{"storeOpen":false}'
expect_code "mengubah pengaturan toko tanpa login ditolak" 401 403
req POST /ib/accounts/abc/reserve
expect_code "reservasi akun tanpa login ditolak" 401

# Daftar dengan isian kosong ditolak SEBELUM menyentuh akun atau mengirim email.
req POST /ib/auth/register "" '{}'
expect_code "daftar dengan isian kosong ditolak (tanpa kirim email)" 400

# Login palsu: salah password (401) bila CAPTCHA mati, atau ditolak CAPTCHA (400) bila CAPTCHA menyala.
req POST /ib/auth/login "" '{"email":"smoke-test-palsu@contoh.invalid","password":"salahsalah123"}'
CAPTCHA_ON=0
if [ "$CODE" = "400" ] && printf '%s' "$BODY" | grep -q '"captcha":true'; then
  CAPTCHA_ON=1
  ok "login palsu ditolak CAPTCHA (CAPTCHA di server MENYALA)"
elif [ "$CODE" = "401" ]; then
  ok "login palsu ditolak: email atau password salah (CAPTCHA di server MATI)"
elif [ "$CODE" = "429" ]; then
  skip "login palsu kena batas permintaan (429). Tunggu semenit lalu ulangi"
else
  bad "login palsu" "diharapkan HTTP 401 atau CAPTCHA 400, dapat $CODE. Isi: ${BODY:0:160}"
fi

# Rute bawaan PocketBase: data koleksi tidak boleh terbaca tamu. (Alamat publik lewat Nginx/tunnel boleh
# membalas 404 karena jalur /api/collections tidak diteruskan; yang tidak boleh hanya 200.)
for col in users orders order_creds mail_queue admin_logs rate_limits; do
  req GET "/api/collections/$col/records"
  if [ "$CODE" = "200" ]; then bad "koleksi $col terbaca tamu lewat API bawaan" "periksa API rules koleksi itu (harus terkunci)"; else ok "koleksi $col tidak terbaca tamu (HTTP $CODE)"; fi
done

# Alamat publik (https): panel admin PocketBase dan login superuser TIDAK boleh terjangkau dari internet.
# (Di 127.0.0.1 panel memang terbuka, jadi pemeriksaan ini hanya jalan untuk alamat https.)
case "$BASE" in
  https://*)
    req GET /_/
    if [ "$CODE" = "200" ]; then bad "panel admin PocketBase (/_/) TERBUKA dari internet" "arahkan domain API lewat Nginx/tunnel yang hanya meneruskan /ib/ dan /api/files/ (backend/deploy/nginx-api-only.conf)"; else ok "panel admin PocketBase tidak terjangkau dari internet (HTTP $CODE)"; fi
    req POST /api/collections/_superusers/auth-with-password "" '{"identity":"smoke-test@contoh.invalid","password":"salahsalah123"}'
    if [ "$CODE" = "400" ] || [ "$CODE" = "200" ]; then bad "login superuser PocketBase terjangkau dari internet (HTTP $CODE)" "tebakan password superuser bisa dilakukan dari luar; batasi jalur /api/ di Nginx/tunnel"; else ok "login superuser PocketBase tidak terjangkau dari internet (HTTP $CODE)"; fi
    ;;
  *) skip "pemeriksaan keterbukaan panel admin hanya untuk alamat https (alamat publik)";;
esac

# ---------------------------------------------------------------- BAGIAN 2
echo
echo "Bagian 2: pemeriksaan dengan akun uji (pengguna biasa)"

if [ -z "${SMOKE_EMAIL:-}" ] || [ -z "${SMOKE_PASSWORD:-}" ]; then
  skip "dilewati: SMOKE_EMAIL dan SMOKE_PASSWORD tidak diisi (lihat petunjuk di awal file)"
elif [ "$CAPTCHA_ON" = "1" ]; then
  skip "dilewati: CAPTCHA menyala di server ini, login uji tidak bisa tanpa token Turnstile"
else
  esc_email="${SMOKE_EMAIL//\\/\\\\}"; esc_email="${esc_email//\"/\\\"}"
  esc_pass="${SMOKE_PASSWORD//\\/\\\\}"; esc_pass="${esc_pass//\"/\\\"}"
  req POST /ib/auth/login "" "{\"email\":\"$esc_email\",\"password\":\"$esc_pass\"}"
  TOKEN="$(printf '%s' "$BODY" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')"
  if [ "$CODE" != "200" ] || [ -z "$TOKEN" ]; then
    bad "login akun uji" "HTTP $CODE. Isi: ${BODY:0:160}"
  else
    ok "login akun uji memberi token"
    if printf '%s' "$BODY" | grep -q '"role":"admin"'; then
      bad "akun uji adalah ADMIN" "pakai akun biasa supaya izin pengguna bisa diuji"
    else
      req GET /ib/auth/me "$TOKEN"
      if [ "$CODE" = "200" ] && printf '%s' "$BODY" | grep -qi "$SMOKE_EMAIL"; then ok "/auth/me dengan token memberi data akun uji"; else bad "/auth/me dengan token" "HTTP $CODE, isi: ${BODY:0:160}"; fi

      for target in "GET /ib/orders" "GET /ib/users" "GET /ib/services?all=1" "GET /ib/promos" "GET /ib/admin/creds-status" "GET /ib/admin/logs" "PATCH /ib/users/abc/block"; do
        m="${target%% *}"; p="${target#* }"
        req "$m" "$p" "$TOKEN"
        expect_code "$m $p untuk pengguna biasa dibalas 403" 403
      done
      req POST /ib/services "$TOKEN" '{"name":"x","price":1,"category":"joki"}'
      expect_code "pengguna biasa tidak bisa menambah layanan" 403
      req PATCH /ib/settings "$TOKEN" '{"storeOpen":false}'
      expect_code "pengguna biasa tidak bisa mengubah pengaturan toko" 403
      req GET /ib/orders/mine "$TOKEN"
      expect_code "pengguna biasa bisa melihat pesanannya sendiri" 200

      if [ "${SMOKE_ORDER:-0}" = "1" ]; then
        # Cari satu layanan non-joki (kategori fruit) supaya tidak butuh data akses akun, lalu kirim harga palsu 1.
        req GET /ib/services
        FRUIT_ID="$(printf '%s' "$BODY" | tr '{' '\n' | grep '"category":"fruit"' | head -1 | sed -n 's/.*"id":\([0-9]*\).*/\1/p')"
        FRUIT_PRICE="$(printf '%s' "$BODY" | tr '{' '\n' | grep '"category":"fruit"' | head -1 | sed -n 's/.*"price":\([0-9]*\).*/\1/p')"
        if [ -z "$FRUIT_ID" ]; then
          skip "uji harga pesanan dilewati: tidak ada layanan kategori fruit yang aktif"
        else
          req POST /ib/orders "$TOKEN" "{\"items\":[{\"serviceId\":$FRUIT_ID,\"qty\":1,\"price\":1}],\"ingame\":\"SmokeTest\"}"
          ORDER_ID="$(printf '%s' "$BODY" | sed -n 's/.*"id":"\([^"]*\)".*/\1/p' | head -1)"
          if [ "$CODE" = "200" ] || [ "$CODE" = "201" ]; then
            if printf '%s' "$BODY" | grep -q "\"price\":$FRUIT_PRICE[,}]"; then ok "harga pesanan dihitung server ($FRUIT_PRICE), bukan dari klien (1)"; else bad "harga pesanan" "harga katalog $FRUIT_PRICE tidak ditemukan di balasan: ${BODY:0:200}"; fi
            if [ -n "$ORDER_ID" ]; then
              req PATCH "/ib/orders/$ORDER_ID" "$TOKEN" '{"status":"cancel"}'
              expect_code "pesanan uji dibatalkan pemiliknya" 200
              req PATCH "/ib/orders/$ORDER_ID" "$TOKEN" '{"status":"done"}'
              expect_code "pengguna biasa tidak bisa menandai pesanan selesai" 403
            else
              bad "id pesanan uji tidak terbaca" "bersihkan manual lewat panel admin: pesanan atas nama akun uji"
            fi
          elif [ "$CODE" = "400" ] && printf '%s' "$BODY" | grep -qiE 'stok|tutup'; then
            skip "uji harga pesanan dilewati: ${BODY:0:120}"
          else
            bad "membuat pesanan uji" "HTTP $CODE. Isi: ${BODY:0:200}"
          fi
        fi
      else
        skip "uji pesanan dilewati (isi SMOKE_ORDER=1 di salinan uji untuk menjalankannya)"
      fi
    fi
  fi
fi

echo
echo "Hasil: $PASS lolos, $FAIL gagal, $SKIP dilewati"
[ "$FAIL" -eq 0 ] || exit 1
exit 0
