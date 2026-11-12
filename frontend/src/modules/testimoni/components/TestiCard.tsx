import { stars } from '@/core/lib/format';
import type { Testimoni } from '../types';

interface Props { t: Testimoni; onOpen: (t: Testimoni) => void; onPhoto: (t: Testimoni) => void; }

export default function TestiCard({ t, onOpen, onPhoto }: Props) {
  return (
    <div className="testi-card" role="button" tabIndex={0} onClick={() => onOpen(t)} onKeyDown={e => e.key === 'Enter' && onOpen(t)}>
      <div className="testi-stars">{stars(t.rating)}</div>
      <div className="testi-msg">"{t.pesan}"</div>
      <div className="testi-footer">
        {t.foto
          ? <img className="testi-avatar testi-avatar-clickable" src={t.foto} alt={t.nama} title={`Lihat foto ${t.nama}`}
              onClick={e => { e.stopPropagation(); onPhoto(t); }} onError={e => (e.currentTarget.style.display = 'none')} />
          : <div className="testi-avatar testi-avatar-placeholder">{(t.nama || '?').charAt(0).toUpperCase()}</div>}
        <div>
          <div className="testi-nama">{t.nama}</div>
          {t.layanan && <div className="testi-layanan">{t.layanan}</div>}
        </div>
      </div>
      <div className="testi-readmore">Lihat selengkapnya</div>
    </div>
  );
}
