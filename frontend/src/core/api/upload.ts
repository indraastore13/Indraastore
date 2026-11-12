import { STORAGE_CONFIG } from '@/core/config';
import { getToken } from '@/core/api/http';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export async function uploadImage(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) throw new Error('Format gambar harus JPG, PNG, WEBP, atau GIF.');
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
