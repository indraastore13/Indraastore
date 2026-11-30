export interface User { uid: string; username: string; email: string; role: 'admin' | 'user'; ingame?: string; joined?: string; blocked?: boolean; blockedNote?: string; }
export interface RegisterInput { username: string; email: string; password: string; ingame: string; captcha?: string; }
// Pendaftaran yang menunggu kode dari email. `ticket` hanya dipegang browser ini (lihat pending.ts).
export interface PendingVerification { email: string; ticket: string; wait: number; }
