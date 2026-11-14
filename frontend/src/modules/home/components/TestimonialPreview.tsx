import { usePoll } from '@/core/hooks/usePoll';
import { byNewest } from '@/core/lib/format';
import { testimoniApi } from '@/modules/testimoni/api';
import TestimonialMarquee from './TestimonialMarquee';
import TestiCard from '@/modules/testimoni/components/TestiCard';
import type { Testimoni } from '@/modules/testimoni/types';

interface Props { onOpen: (t: Testimoni) => void; onPhoto: (t: Testimoni) => void; }

export default function TestimonialPreview({ onOpen, onPhoto }: Props) {
  const { data } = usePoll(() => testimoniApi.list(), [] as Testimoni[], []);
  const top = byNewest(data).slice(0, 3);
  if (top.length === 0) return null;
  return (
    <div className="section">
      <div className="section-title">Testimoni</div>
      <div className="testi-grid">{top.map(t => <TestiCard key={t.id} t={t} onOpen={onOpen} onPhoto={onPhoto} />)}</div>
      <TestimonialMarquee items={byNewest(data)} onOpen={onOpen} />
    </div>
  );
}
