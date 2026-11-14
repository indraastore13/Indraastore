import { statusMap } from '../constants';
import type { Status } from '../types';

const STEPS: [Status, string][] = [['pending', 'Menunggu'], ['process', 'Diproses'], ['done', 'Selesai']];

// Garis tahap pesanan: Menunggu, Diproses, Selesai. Pesanan dibatalkan tidak memakai garis ini (sudah ada badge).
export function OrderStepper({ status }: { status: Status }) {
  if (status === 'cancel') return null;
  const idx = STEPS.findIndex(([s]) => s === status);
  const finished = status === 'done';
  return (
    <ol className={`stepper${finished ? ' stepper-done' : ''}`} aria-label={`Status pesanan: ${statusMap[status]}`}>
      {STEPS.map(([s, label], i) => {
        const cls = i < idx || (finished && i === idx) ? ' is-done' : i === idx ? ' is-current' : '';
        return (
          <li key={s} className={`step${cls}`} style={{ ['--i' as string]: i }} aria-current={i === idx ? 'step' : undefined}>
            <span className="step-dot" />
            <span className="step-label">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
