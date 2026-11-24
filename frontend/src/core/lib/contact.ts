import { SUPPORT_EMAIL } from '@/core/config';

// Tautan mailto ke email resmi toko, dengan subjek dan isi terisi otomatis.
export const mailUrl = (subject: string, body: string) =>
  `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
