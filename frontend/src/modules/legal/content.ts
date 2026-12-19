// Isi halaman Syarat dan Privasi. PENTING untuk pemilik toko: semua kalimat harus sesuai cara toko benar-benar bekerja.
// Bagian yang bergantung pada kebijakan Anda (garansi, pengembalian dana) sengaja TIDAK ditulis di sini.
// Tambahkan sendiri bila ada, dan hanya tulis janji yang benar-benar bisa dipenuhi. Ubah LEGAL_UPDATED tiap isi berubah.
export const LEGAL_UPDATED = '15 November 2026';

export interface LegalSection { title: string; points: string[]; }

export const TERMS: LegalSection[] = [
  { title: 'Tentang Indraa Store', points: [
    'Indraa Store menyediakan jasa joki, penjualan buah, Fruit Magnet, dan Fruit Skin, serta jual beli akun untuk game Blox Fruits di Roblox.',
    'Indraa Store tidak berafiliasi dengan, disponsori, atau didukung oleh Roblox Corporation maupun pengembang Blox Fruits. Semua nama dan merek milik pemiliknya masing-masing.',
  ] },
  { title: 'Risiko akun', points: [
    'Joki dan jual beli akun dapat bertentangan dengan ketentuan Roblox dan Blox Fruits, sehingga akun dapat dibatasi atau ditangguhkan oleh pihak game.',
    'Dengan memesan, Anda memahami risiko ini dan menanggungnya.',
    'Gunakan kata sandi khusus untuk joki dan jangan berikan akses ke email utama Anda.',
  ] },
  { title: 'Pesanan dan pembayaran', points: [
    'Harga dan nama layanan ditetapkan oleh server saat pesanan dibuat.',
    'Pesanan dikonfirmasi dan dibayar lewat WhatsApp resmi toko, lalu diproses oleh admin.',
    'Status pesanan: Menunggu, Diproses, Selesai, atau Batal. Pesanan Menunggu dapat Anda batalkan sendiri. Setelah diproses, hubungi admin lewat WhatsApp.',
    'Admin dapat membatalkan pesanan. Anda akan menerima pemberitahuan lewat email.',
  ] },
  { title: 'Reservasi akun', points: [
    'Saat Anda menekan "Hubungi untuk Beli", akun ditahan atas nama Anda selama 15 menit. Satu pengguna maksimal menahan 2 akun. Lewat 15 menit, akun tersedia lagi.',
  ] },
  { title: 'Tanggung jawab Anda', points: [
    'Berikan data yang benar, serta jaga kerahasiaan kata sandi dan kode verifikasi 6 digit. Admin tidak pernah meminta kode itu.',
    'Jangan menyalahgunakan situs web atau memakai data milik orang lain.',
  ] },
  { title: 'Batas tanggung jawab', points: [
    'Hasil layanan bergantung pada kondisi game dan akun, yang dapat berubah di luar kendali kami.',
    'Toko tidak bertanggung jawab atas tindakan Roblox atau pengembang game terhadap akun Anda.',
    'Syarat ini dapat diperbarui. Versi terbaru selalu ada di halaman ini.',
  ] },
];

export const PRIVACY: LegalSection[] = [
  { title: 'Data yang kami kumpulkan', points: [
    'Akun: username, email, username Roblox, dan kata sandi (disimpan dalam bentuk acak/hash, bukan teks asli).',
    'Pesanan: layanan, harga, status, catatan, dan username Roblox tujuan.',
    'Joki: username, kata sandi, dan 2 backup code Roblox, hanya untuk layanan joki.',
    'Ulasan: nama, rating, pesan, dan foto bila Anda unggah. Ulasan tampil di halaman Testimoni.',
    'Jual akun: data dan foto akun, serta kontak (nomor WhatsApp) yang Anda isi.',
  ] },
  { title: 'Untuk apa data digunakan', points: [
    'Memproses pesanan, mengirim kode verifikasi dan pemberitahuan lewat email, serta menampilkan ulasan terverifikasi.',
    'Angka di beranda (pesanan selesai, rating, akun terjual) berupa jumlah, tanpa data pribadi.',
  ] },
  { title: 'Data akses akun joki', points: [
    'Disimpan terenkripsi (AES-256) di server toko. Kunci enkripsi tidak tersimpan di database maupun salinan cadangannya.',
    'Hanya admin toko yang dapat membukanya, dan setiap pembukaan tercatat di log.',
    'Dihapus otomatis setelah semua pesanan dalam satu checkout selesai, dibatalkan, atau dihapus, dan paling lambat 30 hari setelah dibuat.',
    'Tidak ada sistem yang sepenuhnya aman. Karena itu, gunakan kata sandi khusus, lalu ganti kata sandi dan buat ulang backup code setelah pesanan selesai.',
  ] },
  { title: 'Penyimpanan dan pihak ketiga', points: [
    'Data disimpan di server milik Indraa Store. Lalu lintas situs web dan API melewati Cloudflare, dan email dikirim lewat layanan email (SMTP).',
    'Kami tidak menjual data pribadi Anda.',
  ] },
  { title: 'Hak Anda', points: [
    'Anda dapat meminta akses, perbaikan, atau penghapusan data lewat email resmi toko, dan kami akan menanggapinya lewat email.',
    'Kata sandi dapat diganti kapan saja dari halaman Profil.',
  ] },
  { title: 'Anak dan remaja', points: [
    'Pengguna di bawah umur sebaiknya didampingi orang tua atau wali saat bertransaksi.',
  ] },
  { title: 'Perubahan dan kontak', points: [
    'Kebijakan ini dapat diperbarui. Tanggal pembaruan tercantum di atas halaman.',
    'Pertanyaan atau permintaan: email resmi toko yang tercantum di halaman Bantuan.',
  ] },
];
