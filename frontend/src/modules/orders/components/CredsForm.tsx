import type { Creds } from '../types';

interface Props { value: Creds; onChange: (c: Creds) => void; disabled?: boolean; }

// Form data akses akun joki. Dipakai di Keranjang dan di halaman Pesanan (perbarui data).
export default function CredsForm({ value, onChange, disabled }: Props) {
  const set = (patch: Partial<Creds>) => onChange({ ...value, ...patch });
  const setCode = (i: 0 | 1, v: string) => { const codes: [string, string] = [...value.codes] as [string, string]; codes[i] = v; set({ codes }); };
  return (
    <div className="creds-form">
      <div className="form-group">
        <label className="form-label" htmlFor="rb-user">Username Roblox</label>
        <input id="rb-user" className="form-input" maxLength={20} autoComplete="off" autoCapitalize="none" spellCheck={false} disabled={disabled}
          value={value.username} onChange={e => set({ username: e.target.value })} />
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="rb-pass">Kata sandi Roblox</label>
        <input id="rb-pass" className="form-input" type="password" maxLength={128} autoComplete="new-password" disabled={disabled}
          value={value.password} onChange={e => set({ password: e.target.value })} />
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="rb-code1">Backup code 1</label>
        <input id="rb-code1" className="form-input" maxLength={32} autoComplete="off" spellCheck={false} disabled={disabled}
          value={value.codes[0]} onChange={e => setCode(0, e.target.value)} />
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="rb-code2">Backup code 2</label>
        <input id="rb-code2" className="form-input" maxLength={32} autoComplete="off" spellCheck={false} disabled={disabled}
          value={value.codes[1]} onChange={e => setCode(1, e.target.value)} />
      </div>
      <p className="creds-note">
        Data ini disimpan terenkripsi di server toko, hanya dibuka admin yang mengerjakan pesanan Anda, dan dihapus otomatis setelah pesanan selesai atau dibatalkan.
        Pakai password khusus untuk joki, lalu ganti password dan buat ulang backup code setelah selesai. Jangan tulis data ini di kolom catatan, email, atau chat.
      </p>
    </div>
  );
}
