import { stars } from '@/core/lib/format';
import type { Testimoni } from '@/modules/testimoni/types';

// Deretan ulasan yang bergulir pelan. Daftar digandakan agar putarannya mulus; salinan kedua disembunyikan dari pembaca layar.
const MIN_ITEMS = 4;
const short = (s: string, n = 90) => (s.length > n ? s.slice(0, n).trimEnd() + '...' : s);

export default function TestimonialMarquee({ items, onOpen }: { items: Testimoni[]; onOpen: (t: Testimoni) => void }) {
  if (items.length < MIN_ITEMS) return null;
  const half = Array.from({ length: Math.ceil(8 / items.length) }, () => items).flat();
  return (
    <div className="marquee" style={{ ['--marquee-s' as string]: `${Math.max(30, half.length * 6)}s` }}>
      <div className="marquee-track">
        {[0, 1].map(copy => (
          <div className="marquee-row" key={copy} aria-hidden={copy === 1 ? true : undefined}>
            {half.map((t, i) => (
              <button type="button" className="marquee-item" key={`${t.id}-${i}`} tabIndex={copy === 1 ? -1 : 0} onClick={() => onOpen(t)}>
                <span className="marquee-stars">{stars(t.rating)}</span>
                <span className="marquee-msg">{short(t.pesan)}</span>
                <span className="marquee-nama">{t.nama}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
