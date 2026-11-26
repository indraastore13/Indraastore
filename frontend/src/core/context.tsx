import { createContext, useContext } from 'react';
import type { NoticeType, Page } from '@/core/types';
import type { User } from '@/modules/auth/types';
import type { Service } from '@/modules/services/types';
import type { Settings } from '@/modules/store/types';

export interface Ctx {
  user: User | null;
  isAdmin: boolean;
  settings: Settings;
  services: Service[];
  navigate: (p: Page) => void;
  notify: (msg: string, type?: NoticeType) => void;
  reloadSettings: () => Promise<void>;
  /** id akun yang sedang dibuka lewat alamat /akun/<id>, atau null. */
  accountId: string | null;
  openAccount: (id: string) => void;
  /** replace = true: ganti alamat tanpa menambah/mengurangi riwayat browser (dipakai saat pindah ke WhatsApp). */
  closeAccount: (replace?: boolean) => void;
}
export const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);
