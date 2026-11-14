export type Status = 'pending' | 'process' | 'done' | 'cancel';
export interface Order {
  id: string; code: string; user: string; uid: string; serviceId: number; service: string; price: number;
  status: Status; date: string; ingame: string; note: string; createdAtMs: number;
  // price = harga yang dibayar (sudah dipotong promo); discount = potongan promo (0 bila tanpa promo)
  discount: number; promoCode: string;
  // checkoutId = pengelompok pesanan dari satu kali checkout; hasCreds = data akses akun masih tersimpan (pesanan berjalan)
  checkoutId: string; hasCreds?: boolean;
}
// Data akses akun Roblox untuk layanan joki. Dienkripsi di server, dihapus otomatis saat pesanan selesai/batal.
export interface Creds { username: string; password: string; codes: [string, string]; }
export interface AdminCreds { checkoutId: string; orders: string[]; username: string; password: string; codes: string[]; }
export interface OrderItemInput { serviceId: number; service: string; price: number; }
