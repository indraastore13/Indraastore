import { STORAGE_CONFIG } from '@/core/config';
import { getToken } from '@/core/api/http';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 1600;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// Foto dari ponsel sering melebihi 5 MB. Perkecil di sisi klien (GIF dibiarkan agar animasinya tidak hilang).
async function shrink(file: File): Promise<File> {
  if (file.type === 'image/gif') return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size <= 1.5 * 1024 * 1024) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch { return file; }
}

export async function uploadImage(input: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.includes(input.type)) throw new Error('Format gambar harus JPG, PNG, WEBP, atau GIF.');
  const file = await shrink(input);
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('Ukuran gambar maksimal 5 MB.');
  if (!STORAGE_CONFIG.uploadUrl) throw new Error('Penyimpanan file belum dikonfigurasi. Isi STORAGE_CONFIG.uploadUrl di src/core/config.ts.');
  const form = new FormData();
  form.append('file', file);
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(STORAGE_CONFIG.uploadUrl, { method: 'POST', body: form, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Unggah gagal (status ${res.status})`);
  return (data as { url: string }).url;
}
