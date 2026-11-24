import { SUPPORT_EMAIL, SUPPORT_WA } from '@/core/config';

// Tautan mailto ke email resmi toko, dengan subjek dan isi terisi otomatis.
export const mailUrl = (subject: string, body: string) =>
  `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

// Tautan WhatsApp ke nomor resmi toko, dengan isi pesan terisi otomatis.
export const waUrl = (text: string) => `https://wa.me/${SUPPORT_WA}?text=${encodeURIComponent(text)}`;

// Nomor WhatsApp untuk ditampilkan, contoh: +62 895-3219-40805
export const waDisplay = () => `+${SUPPORT_WA.slice(0, 2)} ${SUPPORT_WA.slice(2, 5)}-${SUPPORT_WA.slice(5, 9)}-${SUPPORT_WA.slice(9)}`;
