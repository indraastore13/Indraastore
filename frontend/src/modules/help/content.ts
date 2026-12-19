// Isi halaman Bantuan dan bagian "Kenapa Indraa Store" di beranda.
// PENTING untuk pemilik toko: semua kalimat di sini harus sesuai kebijakan toko yang sebenarnya.
// Bagian yang bergantung pada kebijakan Anda (pembayaran, garansi, refund) sengaja ditulis netral. Tambahkan detailnya
// di sini bila ada, mis. "garansi X hari", dan hanya tulis janji yang benar-benar bisa Anda penuhi.

export interface Faq { q: string; a: string; }

export const FAQ: Faq[] = [
  { q: 'Bagaimana cara memesan layanan joki, buah, Fruit Magnet, atau Fruit Skin?', a: 'Masuk atau daftar, buka halaman Layanan, tambahkan layanan ke keranjang, lalu selesaikan pemesanan. Untuk layanan joki, isi data akun Roblox Anda; untuk buah, Fruit Magnet, dan Fruit Skin, isi username Roblox tujuan pengiriman. Situs web membuat pesanan Anda, lalu membuka WhatsApp untuk konfirmasi ke admin.' },
  { q: 'Apakah harga dapat berubah setelah saya menyelesaikan pemesanan?', a: 'Harga dan nama layanan ditetapkan oleh server saat pesanan dibuat, bukan oleh peramban Anda. Harga yang tercatat di halaman Pesanan adalah harga saat pesanan itu dibuat.' },
  { q: 'Bagaimana cara memantau status pesanan?', a: 'Buka halaman Pesanan. Setiap pesanan menampilkan tahapnya: Menunggu, Diproses, lalu Selesai. Statusnya diperbarui otomatis tanpa perlu memuat ulang halaman.' },
  { q: 'Dapatkah saya membatalkan pesanan?', a: 'Pesanan yang masih berstatus Menunggu dapat Anda batalkan sendiri dari halaman Pesanan. Jika sudah diproses, hubungi admin lewat WhatsApp.' },
  { q: 'Bagaimana pembayarannya?', a: 'Pembayaran dikonfirmasi lewat WhatsApp setelah pesanan dibuat. Pastikan Anda hanya berkomunikasi dengan nomor WhatsApp resmi toko yang tercantum di halaman ini.' },
  { q: 'Apa itu reservasi akun?', a: 'Saat Anda menekan "Hubungi untuk Beli" di halaman Akun, akun itu ditahan atas nama Anda selama 15 menit supaya tidak dibeli orang lain selagi Anda bicara dengan admin. Satu pengguna dapat menahan maksimal 2 akun sekaligus. Lewat 15 menit, akun tersedia lagi.' },
  { q: 'Apa arti tanda "Pembelian terverifikasi" pada testimoni?', a: 'Tanda itu muncul pada ulasan dari pengguna yang punya pesanan berstatus Selesai di toko ini. Ulasan tanpa tanda itu tetap dapat asli, tetapi belum dapat kami cocokkan dengan pesanan.' },
  { q: 'Joki membutuhkan akses ke akun saya. Bagaimana agar aman?', a: 'Saat memesan layanan joki, Anda mengisi username, kata sandi, dan 2 backup code Roblox. Data itu disimpan terenkripsi di server toko, hanya dibuka admin yang mengerjakan pesanan, dan dihapus otomatis setelah pesanan selesai atau dibatalkan. Tetap pakai kata sandi yang tidak Anda pakai di tempat lain, jangan bagikan akses email utama, dan setelah selesai ganti kata sandi serta buat ulang backup code. Jangan menulis data akun di kolom catatan atau chat WhatsApp.' },
  { q: 'Bagaimana saya tahu pesan WhatsApp itu benar-benar dari admin?', a: 'Nomor WhatsApp resmi toko tercantum di halaman ini dan digunakan oleh tombol WhatsApp di situs web. Admin tidak pernah meminta kode 6 digit yang dikirim ke email Anda. Jangan berikan kode itu kepada siapa pun.' },
  { q: 'Saya ingin menjual akun Blox Fruits saya. Bagaimana caranya?', a: 'Buka halaman Jual Akun, isi data dan unggah foto akun. Admin menilai pengajuan Anda dan menetapkan harga jual, lalu menghubungi Anda lewat WhatsApp. Jangan tulis kata sandi atau email akun di form.' },
  { q: 'Saya lupa kata sandi. Apa yang harus dilakukan?', a: 'Di halaman Masuk, pilih Lupa kata sandi lalu masukkan email Anda. Kode 6 digit dikirim ke email untuk mengatur kata sandi baru. Jika masih dapat masuk, kata sandi juga dapat diganti dari halaman Profil.' },
];

export const TRUST_POINTS: { title: string; text: string }[] = [
  { title: 'Harga dihitung server', text: 'Harga pesanan ditetapkan server saat pesanan dibuat, tidak dapat diubah dari peramban.' },
  { title: 'Status dapat dipantau', text: 'Pantau pesanan dari Menunggu, Diproses, sampai Selesai langsung di situs web.' },
  { title: 'Ulasan terverifikasi', text: 'Ulasan dari pembeli yang pesanannya selesai diberi tanda pembelian terverifikasi.' },
  { title: 'Akun ditahan 15 menit', text: 'Akun yang sedang Anda tanyakan ditahan atas nama Anda, jadi tidak diambil orang lain.' },
];

export const SAFE_TIPS: string[] = [
  'Bertransaksi hanya lewat nomor WhatsApp resmi toko yang tercantum di halaman Bantuan.',
  'Jangan berikan kode 6 digit dari email kepada siapa pun, termasuk yang mengaku admin.',
  'Simpan kode pesanan (BJK-xxx) sebagai bukti transaksi.',
  'Gunakan kata sandi khusus untuk layanan joki; setelah selesai, ganti kata sandi dan buat ulang backup code.',
  'Isi data akun joki hanya di form checkout, jangan di kolom catatan atau chat.',
];
