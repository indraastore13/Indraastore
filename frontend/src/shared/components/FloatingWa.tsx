import { waUrl } from '@/core/lib/contact';
import Icon from './Icons';
import './floatingWa.css';

// Tombol WhatsApp melayang di pojok kanan bawah: pembeli bisa bertanya ke admin dari halaman mana pun.
export default function FloatingWa() {
  return (
    <a className="fwa" href={waUrl('Halo Indraa Store, saya ingin bertanya.')} target="_blank" rel="noreferrer" aria-label="Tanya admin lewat WhatsApp">
      <span className="fwa-label">Tanya admin</span>
      <span className="fwa-btn"><Icon name="chat" size={24} /></span>
    </a>
  );
}
