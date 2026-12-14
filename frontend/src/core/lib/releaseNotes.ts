// Mengubah catatan rilis GitHub (teks biasa atau Markdown sederhana) menjadi daftar yang rapi untuk dialog pembaruan.
// Aturan penulisan di GitHub: satu perubahan per baris, diawali "- ". Judul kelompok (mis. "## Perbaikan") bersifat opsional.
export interface NoteGroup { title: string; items: string[] }

const clean = (s: string): string => s
  .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1') // tautan Markdown -> teksnya saja
  .replace(/<[^>]*>/g, '')
  .replace(/(\*\*|__|`)/g, '')
  .replace(/\s+/g, ' ')
  .trim();

export function parseNotes(raw: string, maxItems = 12): NoteGroup[] {
  const groups: NoteGroup[] = [];
  let cur: NoteGroup = { title: '', items: [] };
  let total = 0;
  const flush = () => { if (cur.items.length) groups.push(cur); };
  for (const line0 of String(raw || '').replace(/\r/g, '').split('\n')) {
    let line = line0.trim();
    if (!line || /^(-{3,}|={3,}|\*{3,})$/.test(line) || /^\**full changelog/i.test(line)) continue;
    const h = /^#{1,6}\s*(.+)$/.exec(line);
    if (h) { flush(); cur = { title: clean(h[1]).replace(/:$/, ''), items: [] }; continue; }
    line = line.replace(/^([-*•+]|\d+[.)])\s+/, '');
    const t = clean(line);
    if (!t || total >= maxItems) continue;
    cur.items.push(t.length > 200 ? `${t.slice(0, 197)}...` : t);
    total++;
  }
  flush();
  return groups;
}
