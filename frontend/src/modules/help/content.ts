// Isi halaman Bantuan dan bagian "Kenapa Indraa Store" di beranda.
// PENTING untuk pemilik toko: semua kalimat di sini harus sesuai kebijakan toko yang sebenarnya.
// Bagian yang bergantung pada kebijakan Anda (pembayaran, garansi, refund) sengaja ditulis netral. Tambahkan detailnya
// di sini bila ada, mis. "garansi X hari", dan hanya tulis janji yang benar-benar bisa Anda penuhi.

export interface Faq { q: string; a: string; }

export const FAQ: Faq[] = [
  { q: 'Bagaimana cara memesan layanan joki atau buah?', a: 'Masuk atau daftar, buka halaman Layanan, tambahkan layanan ke keranjang, lalu checkout. Untuk layanan joki, isi data akun Roblox Anda; untuk buah, isi username Roblox tujuan pengiriman. Website membuat pesanan Anda, lalu membuka WhatsApp untuk konfirmasi ke admin.' },
  { q: 'Apakah harga bisa berubah setelah saya checkout?', a: 'Harga dan nama layanan ditetapkan oleh server saat pesanan dibuat, bukan oleh browser Anda. Harga yang tercatat di halaman Pesanan adalah harga saat pesanan itu dibuat.' },
  { q: 'Bagaimana cara memantau status pesanan?', a: 'Buka halaman Pesanan. Setiap pesanan menampilkan tahapnya: Menunggu, Diproses, lalu Selesai. Statusnya diperbarui otomatis tanpa perlu memuat ulang halaman.' },
  { q: 'Bisakah saya membatalkan pesanan?', a: 'Pesanan yang masih berstatus Menunggu bisa Anda batalkan sendiri dari halaman Pesanan. Jika sudah diproses, hubungi admin lewat WhatsApp.' },
  { q: 'Bagaimana pembayarannya?', a: 'Pembayaran dikonfirmasi lewat WhatsApp setelah pesanan dibuat. Pastikan Anda hanya berkomunikasi dengan nomor WhatsApp resmi toko yang tercantum di halaman ini.' },
  { q: 'Apa itu reservasi akun?', a: 'Saat Anda menekan "Hubungi untuk Beli" di halaman Akun, akun itu ditahan atas nama Anda selama 15 menit supaya tidak dibeli orang lain selagi Anda bicara dengan admin. Satu pengguna dapat menahan maksimal 2 akun sekaligus. Lewat 15 menit, akun tersedia lagi.' },
  { q: 'Apa arti tanda "Pembelian terverifikasi" pada testimoni?', a: 'Tanda itu muncul pada ulasan dari pengguna yang punya pesanan berstatus Selesai di toko ini. Ulasan tanpa tanda itu tetap bisa asli, tetapi belum bisa kami cocokkan dengan pesanan.' },
  { q: 'Joki membutuhkan akses ke akun saya. Bagaimana agar aman?', a: 'Saat checkout layanan joki, Anda mengisi username, password, dan 2 backup code Roblox. Data itu disimpan terenkripsi di server toko, hanya dibuka admin yang mengerjakan pesanan, dan dihapus otomatis setelah pesanan selesai atau dibatalkan. Tetap pakai password yang tidak Anda pakai di tempat lain, jangan bagikan akses email utama, dan setelah selesai ganti password serta buat ulang backup code. Jangan menulis data akun di kolom catatan atau chat WhatsApp.' },
  { q: 'Bagaimana saya tahu pesan WhatsApp itu benar-benar dari admin?', a: 'Nomor WhatsApp resmi toko tercantum di halaman ini dan dipakai oleh tombol WhatsApp di website. Admin tidak pernah meminta kode 6 digit yang dikirim ke email Anda. Jangan berikan kode itu kepada siapa pun.' },
  { q: 'Saya ingin menjual akun Blox Fruits saya. Bagaimana caranya?', a: 'Buka halaman Jual Akun, isi data dan unggah foto akun. Admin menilai pengajuan Anda dan menetapkan harga jual, lalu menghubungi Anda lewat WhatsApp. Jangan tulis password atau email akun di form.' },
  { q: 'Saya lupa password. Apa yang harus dilakukan?', a: 'Di halaman Masuk, pilih Lupa password lalu masukkan email Anda. Kode 6 digit dikirim ke email untuk mengatur password baru. Jika masih bisa masuk, password juga bisa diganti dari halaman Profil.' },
];

export const TRUST_POINTS: { title: string; text: string }[] = [
  { title: 'Harga dihitung server', text: 'Harga pesanan ditetapkan server saat checkout, tidak bisa diubah dari browser.' },
  { title: 'Status bisa dipantau', text: 'Pantau pesanan dari Menunggu, Diproses, sampai Selesai langsung di website.' },
  { title: 'Ulasan terverifikasi', text: 'Ulasan dari pembeli yang pesanannya selesai diberi tanda pembelian terverifikasi.' },
  { title: 'Akun ditahan 15 menit', text: 'Akun yang sedang Anda tanyakan ditahan atas nama Anda, jadi tidak diambil orang lain.' },
];

export const SAFE_TIPS: string[] = [
  'Bertransaksi hanya lewat nomor WhatsApp resmi toko yang tercantum di halaman Bantuan.',
  'Jangan berikan kode 6 digit dari email kepada siapa pun, termasuk yang mengaku admin.',
  'Simpan kode pesanan (BJK-xxx) sebagai bukti transaksi.',
  'Gunakan password khusus untuk layanan joki; setelah selesai, ganti password dan buat ulang backup code.',
  'Isi data akun joki hanya di form checkout, jangan di kolom catatan atau chat.',
];
