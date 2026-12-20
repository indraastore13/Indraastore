// Isi halaman Bantuan dan bagian "Kenapa Indraa Store" di beranda.
// PENTING untuk pemilik toko: semua kalimat di sini harus sesuai kebijakan toko yang sebenarnya.
// Bagian yang bergantung pada kebijakan Anda (pembayaran, garansi, refund) sengaja ditulis netral. Tambahkan detailnya
// di sini bila ada, mis. "garansi X hari", dan hanya tulis janji yang benar-benar bisa Anda penuhi.

export interface Faq { q: string; a: string; }

export const FAQ: Faq[] = [
  { q: 'Bagaimana cara memesan layanan joki, buah, Fruit Magnet, atau Fruit Skin?', a: 'Masuk atau daftar, pilih layanan di halaman Layanan, tambahkan ke keranjang, lalu buat pesanan. Isi data akun Roblox untuk joki, atau username Roblox tujuan pengiriman untuk buah, Fruit Magnet, dan Fruit Skin. Konfirmasi dilanjutkan lewat WhatsApp.' },
  { q: 'Apakah harga dapat berubah setelah pesanan dibuat?', a: 'Tidak. Harga ditetapkan server saat pesanan dibuat dan tercatat di halaman Pesanan.' },
  { q: 'Bagaimana cara memantau status pesanan?', a: 'Buka halaman Pesanan. Status Menunggu, Diproses, dan Selesai diperbarui otomatis.' },
  { q: 'Dapatkah pesanan dibatalkan?', a: 'Pesanan berstatus Menunggu dapat dibatalkan dari halaman Pesanan. Jika sudah diproses, hubungi admin lewat WhatsApp.' },
  { q: 'Bagaimana pembayarannya?', a: 'Pembayaran dikonfirmasi lewat WhatsApp setelah pesanan dibuat. Gunakan hanya nomor WhatsApp resmi toko yang tercantum di halaman ini.' },
  { q: 'Apa itu reservasi akun?', a: 'Akun ditahan atas nama pengguna selama 15 menit setelah tombol "Hubungi untuk Beli" ditekan. Satu pengguna dapat menahan maksimal 2 akun. Setelah 15 menit, akun tersedia kembali.' },
  { q: 'Apa arti tanda "Pembelian terverifikasi" pada testimoni?', a: 'Tanda ini muncul pada ulasan dari pengguna yang memiliki pesanan berstatus Selesai. Ulasan tanpa tanda ini belum dapat dicocokkan dengan pesanan.' },
  { q: 'Bagaimana keamanan data akun pada layanan joki?', a: 'Username, kata sandi, dan 2 backup code Roblox disimpan terenkripsi, hanya dibuka admin yang mengerjakan pesanan, dan dihapus otomatis setelah pesanan selesai atau dibatalkan. Gunakan kata sandi khusus, lalu ganti kata sandi dan buat ulang backup code setelah selesai. Jangan menulis data akun di kolom catatan atau chat.' },
  { q: 'Bagaimana memastikan pesan WhatsApp berasal dari admin?', a: 'Nomor resmi toko tercantum di halaman ini. Admin tidak pernah meminta kode 6 digit dari email. Jangan berikan kode itu kepada siapa pun.' },
  { q: 'Bagaimana cara menjual akun Blox Fruits?', a: 'Buka halaman Jual Akun, isi data, dan unggah foto akun. Admin menilai pengajuan, menetapkan harga jual, lalu menghubungi lewat WhatsApp. Jangan menulis kata sandi atau email akun di formulir.' },
  { q: 'Bagaimana jika lupa kata sandi?', a: 'Pilih Lupa kata sandi di halaman Masuk, lalu masukkan email untuk menerima kode 6 digit. Pengguna yang masih dapat masuk juga dapat mengganti kata sandi di halaman Profil.' },
];

export const TRUST_POINTS: { title: string; text: string }[] = [
  { title: 'Harga dihitung server', text: 'Harga ditetapkan server saat pesanan dibuat dan tidak dapat diubah dari peramban.' },
  { title: 'Status dapat dipantau', text: 'Pesanan dipantau dari Menunggu, Diproses, sampai Selesai langsung di situs web.' },
  { title: 'Ulasan terverifikasi', text: 'Ulasan dari pesanan yang selesai diberi tanda pembelian terverifikasi.' },
  { title: 'Akun ditahan 15 menit', text: 'Akun yang sedang ditanyakan ditahan atas nama pengguna, sehingga tidak diambil orang lain.' },
];

export const SAFE_TIPS: string[] = [
  'Bertransaksi hanya lewat nomor WhatsApp resmi toko yang tercantum di halaman Bantuan.',
  'Jangan berikan kode 6 digit dari email kepada siapa pun, termasuk yang mengaku admin.',
  'Simpan kode pesanan (BJK-xxx) sebagai bukti transaksi.',
  'Gunakan kata sandi khusus untuk joki, lalu ganti kata sandi dan buat ulang backup code setelah selesai.',
  'Isi data akun joki hanya di formulir checkout, bukan di kolom catatan atau chat.',
];
