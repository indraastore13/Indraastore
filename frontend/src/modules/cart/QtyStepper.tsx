import { useEffect, useState } from 'react';
import { QTY_MAX } from '@/modules/services/data/qty';

// Pengatur jumlah: tombol − / + dan kolom angka yang bisa diketik langsung (disimpan saat kolom ditinggalkan atau Enter).
export default function QtyStepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const commit = () => {
    const n = parseInt(text, 10);
    const next = Number.isFinite(n) ? Math.min(QTY_MAX, Math.max(1, n)) : value;
    setText(String(next));
    if (next !== value) onChange(next);
  };
  return (
    <div className="qty-stepper" role="group" aria-label={label}>
      <button type="button" aria-label="Kurangi jumlah" disabled={value <= 1} onClick={() => onChange(value - 1)}>−</button>
      <input
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={3}
        value={text}
        aria-label="Jumlah"
        onChange={e => setText(e.target.value.replace(/\D/g, ''))}
        onBlur={commit}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit(); } }}
      />
      <button type="button" aria-label="Tambah jumlah" disabled={value >= QTY_MAX} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}
