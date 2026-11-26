import type { MouseEvent, ReactNode } from 'react';
import { useApp } from '@/core/context';
import { PATHS } from '@/core/lib/routes';
import type { Page } from '@/core/types';

// Tautan ke halaman internal: berupa <a href> sungguhan, jadi bisa dibuka di tab baru (klik tengah / Ctrl+klik),
// disalin alamatnya, dan diikuti mesin pencari. Klik biasa tetap berpindah halaman tanpa muat ulang.
export default function NavLink({ page, className, onNavigate, children }: { page: Page; className?: string; onNavigate?: () => void; children: ReactNode }) {
  const { navigate } = useApp();
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // biarkan browser yang menangani
    e.preventDefault();
    onNavigate?.();
    navigate(page);
  };
  return <a href={PATHS[page]} className={className} onClick={onClick}>{children}</a>;
}
