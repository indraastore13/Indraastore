// Ekspor tabel ke file CSV (dibuka di Excel / Google Sheets). Sel yang diawali = + - @ diberi tanda kutip di depan
// supaya tidak dibaca sebagai rumus oleh spreadsheet (mencegah "CSV injection" dari isi yang diketik pengguna).
const cell = (v: string | number): string => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function downloadCsv(filename: string, rows: (string | number)[][]): void {
  const text = '\uFEFF' + rows.map(r => r.map(cell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
