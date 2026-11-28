import { stars } from '@/core/lib/format';
import type { Testimoni } from '../types';

interface Props {
  t: Testimoni; onOpen: (t: Testimoni) => void; onPhoto: (t: Testimoni) => void;
  // Hanya diberikan untuk testimoni milik pengguna yang sedang masuk.
  onEdit?: (t: Testimoni) => void; onDelete?: (t: Testimoni) => void;
}

export default function TestiCard({ t, onOpen, onPhoto, onEdit, onDelete }: Props) {
  return (
    <div className="testi-card" role="button" tabIndex={0} onClick={() => onOpen(t)} onKeyDown={e => e.key === 'Enter' && onOpen(t)}>
      {t.foto && (
        <img className="testi-photo" src={t.foto} alt={`Foto dari ${t.nama}`} loading="lazy"
          onClick={e => { e.stopPropagation(); onPhoto(t); }} onError={e => (e.currentTarget.style.display = 'none')} />
      )}
      <div className="testi-stars">{stars(t.rating)}{t.verified && <span className="verified-badge">Pembelian terverifikasi</span>}</div>
      <div className="testi-msg">{t.pesan}</div>
      <div className="testi-footer">
        <div className="testi-nama">{t.nama}</div>
        {t.layanan && <div className="testi-layanan">{t.layanan}</div>}
      </div>
      {(onEdit || onDelete) && (
        <div className="testi-mine" onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
          {onEdit && <button className="action-btn" onClick={() => onEdit(t)}>Edit</button>}
          {onDelete && <button className="action-btn action-cancel" onClick={() => onDelete(t)}>Hapus</button>}
        </div>
      )}
    </div>
  );
}
