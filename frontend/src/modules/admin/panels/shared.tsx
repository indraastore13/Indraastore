import type { ReactNode } from 'react';

export function Empty({ cols, text }: { cols: number; text: string }): ReactNode {
  return <thead><tr><th colSpan={cols} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text2)' }}>{text}</th></tr></thead>;
}

export const mono = { fontFamily: 'Rajdhani,sans-serif', color: 'var(--cyan)' } as const;
