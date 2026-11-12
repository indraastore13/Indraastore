const STEPS = [
  ['01', 'Pilih Layanan', 'Pilih paket joki sesuai kebutuhan dan masukkan ke keranjang'],
  ['02', 'Masuk & Checkout', 'Masuk ke akun, isi detail akun Anda, dan konfirmasi pesanan'],
  ['03', 'Proses Joki', 'Tim kami memproses pesanan Anda dengan cepat dan aman'],
  ['04', 'Selesai', 'Pesanan selesai dan akun Anda telah ditingkatkan.'],
];

export default function HowItWorks() {
  return (
    <div className="section">
      <div className="section-title">Cara <span>Kerja</span></div>
      <div className="section-sub">Proses pemesanan mudah dan transparan</div>
      <div className="how-grid">
        {STEPS.map(([num, title, desc]) => (
          <div className="how-item" key={num}><div className="how-num">{num}</div><div className="how-title">{title}</div><div className="how-desc">{desc}</div></div>
        ))}
      </div>
    </div>
  );
}
