interface Props { value: string; onChange: (v: string) => void; autoFocus?: boolean; disabled?: boolean; }

// Kolom kode 6 digit. Satu <input> (bukan 6 kotak) supaya tempel (paste) dan isi-otomatis kode dari
// email/SMS di HP tetap jalan.
export default function CodeInput({ value, onChange, autoFocus, disabled }: Props) {
  return (
    <input
      className="form-input code-input"
      value={value}
      onChange={e => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9]*"
      maxLength={6}
      placeholder="000000"
      aria-label="Kode 6 digit dari email"
      autoFocus={autoFocus}
      disabled={disabled}
    />
  );
}
