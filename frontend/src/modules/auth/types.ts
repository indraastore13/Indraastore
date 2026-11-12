export interface User { uid: string; username: string; email: string; role: 'admin' | 'user'; ingame?: string; joined?: string; }
export interface RegisterInput { username: string; email: string; password: string; ingame: string; }
