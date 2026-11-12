import { WHATSAPP_NUMBER } from '@/core/config';

export const waUrl = (text: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
