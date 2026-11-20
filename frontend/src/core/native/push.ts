// Notifikasi push (FCM) untuk aplikasi Android. Di browser biasa semua fungsi di sini tidak melakukan apa-apa.
// Alur: login -> minta izin -> ambil token FCM -> daftarkan ke server (/ib/push/register). Server yang mengirim
// push (pesanan masuk untuk admin, perubahan status untuk pembeli); tidak ada kunci rahasia di aplikasi.
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { request, send } from '@/core/api/http';

export const isNative = (): boolean => Capacitor.isNativePlatform();

type OpenHandler = (route: string) => void;
type ForegroundHandler = (title: string, body: string) => void;

let listening = false;
let token: string | null = null;
let uploaded = '';

async function upload(attempt = 1): Promise<void> {
  if (!token || uploaded === token) return;
  const t = token;
  try {
    await request('/push/register', send('POST', { token: t, platform: 'android' }));
    uploaded = t;
  } catch {
    if (attempt < 4) window.setTimeout(() => { void upload(attempt + 1); }, attempt * 15000);
  }
}

// Dipasang sekali saat aplikasi dibuka.
export function initPush(onForeground: ForegroundHandler, onOpen: OpenHandler): void {
  if (!isNative() || listening) return;
  listening = true;
  void PushNotifications.addListener('registration', (t) => { token = t.value; uploaded = ''; void upload(); });
  // Aplikasi sedang terbuka: Android tidak menampilkan notifikasi FCM sendiri, jadi tampilkan sebagai toast.
  void PushNotifications.addListener('pushNotificationReceived', (n) => onForeground(n.title || 'Indraa Store', n.body || ''));
  // Notifikasi diketuk: buka halaman yang sesuai (hanya alamat dalam daftar putih).
  void PushNotifications.addListener('pushNotificationActionPerformed', (a) => {
    const r = String((a.notification.data as Record<string, unknown> | undefined)?.route ?? '');
    if (r === '/admin' || r === '/pesanan' || r === '/jual-akun') onOpen(r);
  });
}

// Dipanggil setiap pengguna login / sesi dipulihkan. Aman dipanggil berulang.
// Mengembalikan false bila izin notifikasi ditolak (supaya UI bisa memberi tahu).
export async function registerPush(): Promise<boolean> {
  if (!isNative()) return true;
  try {
    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === 'prompt' || perm.receive === 'prompt-with-rationale') perm = await PushNotifications.requestPermissions();
    if (perm.receive !== 'granted') return false;
    await PushNotifications.register();
    if (token) void upload();
    return true;
  } catch { return true; }
}

// Dipanggil SEBELUM keluar akun: perangkat ini berhenti menerima notifikasi akun tersebut.
export async function unregisterPush(): Promise<void> {
  if (!isNative()) return;
  const t = token;
  token = null; uploaded = '';
  try { if (t) await request('/push/unregister', send('POST', { token: t })); } catch { /* server membersihkan token mati sendiri */ }
  try { await PushNotifications.unregister(); } catch { /* abaikan */ }
}
