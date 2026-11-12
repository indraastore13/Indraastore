import { request, send } from '@/core/api/http';
import type { Settings } from './types';

export const settingsApi = {
  get: () => request<Settings>('/settings'),
  update: (patch: Partial<Settings>) => request<Settings>('/settings', send('PATCH', patch)),
};
