# INDRAA STORE (React + TypeScript, modular)

    npm install
    npm run dev       # pengembangan
    npm run build     # produksi (folder dist)

## Struktur
    src/
      main.tsx                    titik masuk
      styles/global.css           stylesheet global
      app/                        perakitan aplikasi
        App.tsx                   provider, layout, modal global
        PageRouter.tsx            pemetaan menu -> halaman
        hooks/                    useNotice, useAuth, useStoreSettings
      core/                       lapisan bersama non-UI
        config.ts                 apiBaseUrl, uploadUrl, email bantuan (SUPPORT_EMAIL), email admin
        context.tsx  types.ts
        api/                      http.ts (klien fetch), upload.ts (unggah gambar)
        hooks/usePoll.ts          pemuatan ulang data berkala
        lib/                      format.ts, contact.ts, returnTo.ts, scrollLock.ts
      shared/components/          Modal, Navbar, Notification
      modules/                    satu folder per modul/menu
        auth/        AuthPage, api, types, validation
        home/        HomePage + components (Hero, HowItWorks, TestimonialPreview, Footer)
        services/    ServicesPage, ServiceCard, data/ (daftar layanan, kategori)
        cart/        CartPage, useCart, useCheckout, orderEmail
        orders/      OrdersPage, api, types, constants, components/StatusBadge
        accounts/    AccountsPage, api, types, utils, components/DetailSection
        testimoni/   TestimoniPage, api, types, components (TestiCard, TestiDetail)
        store/       api, types (pengaturan toko: buka/tutup, harga, stok)
        users/       api (data pengguna, dipakai admin)
        admin/       AdminPage + panels/
                     DashboardPanel, OrdersPanel, StorePanel,
                     UsersPanel, AccountsPanel, TestimoniPanel

Setiap modul memiliki `api.ts` dan `types.ts` sendiri. Impor memakai alias `@/` (= `src/`).

## Konfigurasi (src/core/config.ts)
- `API_ORIGIN`: alamat publik API (HTTPS). Isi dengan satu perintah: `npm run set-api -- https://api-toko.domainanda.com` (mengubah `config.ts`, `index.html`, dan `vercel.json` sekaligus).
- `DATABASE_CONFIG.apiBaseUrl` = `API_ORIGIN + '/ib'`; `STORAGE_CONFIG.uploadUrl` = `API_ORIGIN + '/ib/upload'` (POST multipart field `file`, balasan `{ "url": "..." }`).

## Kontrak API
Sesi memakai token: login/register membalas data user + `token`; klien menyimpannya dan mengirim `Authorization: Bearer <token>` pada setiap permintaan (frontend dan API boleh beda domain, tanpa cookie). Semua path berada di bawah `/ib`.
- auth: POST /auth/login, /auth/register, /auth/logout; GET /auth/me
- store: GET /settings; PATCH /settings { storeOpen?, prices?, fruitStock? }
- orders: GET /orders/mine; GET /orders (admin); POST /orders; PATCH/DELETE /orders/:id
- accounts: GET/POST /accounts; PATCH/DELETE /accounts/:id; POST /accounts/:id/reserve (atomik)
- testimoni: GET /testimoni (semua tampil, tanpa persetujuan admin); POST /testimoni (pengguna login, langsung tampil); POST /testimoni/admin; PATCH/DELETE /testimoni/:id
- home: GET /stats (publik) -> { completedOrders: number } (jumlah pesanan berstatus done)
- users: GET /users; DELETE /users/:id

Otorisasi admin dan kepemilikan pesanan wajib ditegakkan di server.
