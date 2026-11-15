// Garis pemisah antar bagian beranda: garis hitam, permata kecil di tengah. Dekoratif saja.
export default function SectionDivider() {
  return <div className="section-divider" aria-hidden="true"><span className="section-divider-line" /><span className="section-divider-gem" /><span className="section-divider-line" /></div>;
}
