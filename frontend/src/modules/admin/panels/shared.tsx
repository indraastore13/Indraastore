import type { ReactNode } from 'react';

export function Empty({ cols, text }: { cols: number; text: string }): ReactNode {
  return <thead><tr><th colSpan={cols} className="table-empty">{text}</th></tr></thead>;
}

export const mono = { fontVariantNumeric: 'tabular-nums' } as const;
