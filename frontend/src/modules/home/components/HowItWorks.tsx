const STEPS = [
  ['01', 'Pilih layanan', 'Tambahkan layanan yang dibutuhkan ke keranjang.'],
  ['02', 'Masuk dan checkout', 'Isi data akun (untuk joki) dan catatan bila ada.'],
  ['03', 'Konfirmasi', 'Pesanan dikonfirmasi lewat email.'],
  ['04', 'Pengerjaan', 'Status pesanan dapat dilihat di halaman Pesanan.'],
];

export default function HowItWorks() {
  return (
    <div className="section">
      <div className="section-title">Cara pesan</div>
      <div className="how-grid">
        {STEPS.map(([num, title, desc]) => (
          <div className="how-item" key={num}><div className="how-num">{num}</div><div className="how-title">{title}</div><div className="how-desc">{desc}</div></div>
        ))}
      </div>
    </div>
  );
}
