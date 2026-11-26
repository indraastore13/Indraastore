import Modal from '@/shared/components/Modal';
import { stars } from '@/core/lib/format';
import type { Testimoni as T } from '../types';

export default function TestiDetail({ t, onClose, onPhoto }: { t: T | null; onClose: () => void; onPhoto: (t: T) => void }) {
  return (
    <Modal open={!!t} onClose={onClose} className="testi-detail-box" label="Detail testimoni">
      {t && (
        <>
          {t.foto && <img className="testi-detail-photo" src={t.foto} alt={`Foto dari ${t.nama}`} onClick={() => onPhoto(t)} onError={e => (e.currentTarget.style.display = 'none')} />}
          <div className="testi-stars">{stars(t.rating)}{t.verified && <span className="verified-badge">Pembelian terverifikasi</span>}</div>
          <div className="testi-detail-msg">{t.pesan}</div>
          <div className="testi-nama">{t.nama}</div>
          {t.layanan && <div className="testi-layanan">{t.layanan}</div>}
          <div className="modal-btns"><button className="modal-btn modal-cancel" onClick={onClose}>Tutup</button></div>
        </>
      )}
    </Modal>
  );
}
