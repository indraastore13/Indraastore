export type Status = 'pending' | 'process' | 'done' | 'cancel';
export interface Order {
  id: string; code: string; user: string; uid: string; serviceId: number; service: string; qty: number; price: number;
  status: Status; date: string; ingame: string; note: string; createdAtMs: number;
  // qty = jumlah layanan di baris ini (pesanan lama = 1); price = total yang dibayar untuk seluruh jumlah (harga satuan × qty, sudah dipotong promo); discount = potongan promo (0 bila tanpa promo)
  discount: number; promoCode: string;
  // checkoutId = pengelompok pesanan dari satu kali checkout; hasCreds = data akses akun masih tersimpan (pesanan berjalan)
  checkoutId: string; hasCreds?: boolean;
  // accountId terisi = pesanan pembelian akun (menu Akun, serviceId 0); kosong = pesanan layanan
  accountId?: string;
}
// Data akses akun Roblox untuk layanan joki. Dienkripsi di server, dihapus otomatis saat pesanan selesai/batal.
export interface Creds { username: string; password: string; codes: [string, string]; }
export interface AdminCreds { checkoutId: string; orders: string[]; username: string; password: string; codes: string[]; }
// Klien hanya mengirim id dan jumlah. Nama dan harga selalu dihitung server dari katalog.
export interface OrderItemInput { serviceId: number; qty: number; }
