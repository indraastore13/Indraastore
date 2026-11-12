import Modal from '@/shared/components/Modal';
import { stars } from '@/core/lib/format';
import type { Testimoni as T } from '../types';

export default function TestiDetail({ t, onClose, onPhoto }: { t: T | null; onClose: () => void; onPhoto: (t: T) => void }) {
  return (
    <Modal open={!!t} onClose={onClose}>
      {t && (
        <>
          <button className="testi-detail-close" aria-label="Tutup" onClick={onClose}>✕</button>
          {t.foto ? <img className="testi-detail-photo testi-avatar-clickable" src={t.foto} alt={t.nama} onClick={() => onPhoto(t)} />
                  : <div className="testi-detail-photo testi-avatar-placeholder" style={{ fontSize: '2.5rem' }}>{(t.nama || '?').charAt(0).toUpperCase()}</div>}
          <div className="testi-detail-stars">{stars(t.rating)}</div>
          <div className="testi-detail-msg">"{t.pesan}"</div>
          <div className="testi-detail-nama">{t.nama}</div>
          {t.layanan && <div className="testi-detail-layanan">{t.layanan}</div>}
        </>
      )}
    </Modal>
  );
}
