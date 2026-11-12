import { useCallback, useRef, useState } from 'react';
import type { NoticeType } from '@/core/types';

export function useNotice() {
  const [notice, setNotice] = useState({ msg: '', type: 'success' as NoticeType, show: false });
  const timer = useRef<number>();
  const notify = useCallback((msg: string, type: NoticeType = 'success') => {
    setNotice({ msg, type, show: true });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(n => ({ ...n, show: false })), 3000);
  }, []);
  return { notice, notify };
}
