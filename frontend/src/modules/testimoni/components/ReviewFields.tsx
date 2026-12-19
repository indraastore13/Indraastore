import { useId } from 'react';

const LABELS = ['', 'Sangat Buruk', 'Buruk', 'Cukup', 'Baik', 'Sangat Baik'];
const GOOD = ['Pengiriman sangat cepat', 'Produk sesuai', 'Respons admin cepat', 'Admin ramah'];
const BAD = ['Pengiriman lambat', 'Produk tidak sesuai', 'Respons admin lambat', 'Pelayanan kurang ramah'];
const isGood = (r: number) => r >= 4;

interface Props {
  rating: number; topics: string[]; comment: string; maxComment: number; needTopic: boolean;
  onRating: (n: number) => void; onTopics: (t: string[]) => void; onComment: (s: string) => void;
}

// Bagian isi formulir ulasan: bintang, topik singkat, dan masukan tertulis.
export default function ReviewFields({ rating, topics, comment, maxComment, needTopic, onRating, onTopics, onComment }: Props) {
  const id = useId();
  const pick = (n: number) => {
    // Daftar topik berbeda untuk rating tinggi dan rendah, jadi pilihan lama dikosongkan bila kelompoknya berganti.
    if (rating > 0 && isGood(rating) !== isGood(n)) onTopics([]);
    onRating(n);
  };
  const toggle = (t: string) => onTopics(topics.includes(t) ? topics.filter(x => x !== t) : [...topics, t]);
  return (
    <>
      <div className="rv-ask" id={`${id}-r`}>Berapa rating untuk pesanan ini?</div>
      <div className="rv-stars" role="radiogroup" aria-labelledby={`${id}-r`}>
        {[1, 2, 3, 4, 5].map(n => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} dari 5`}
            className={`rv-star ${n <= rating ? 'on' : ''}`} onClick={() => pick(n)}>★</button>
        ))}
      </div>
      {rating > 0 && <div className={`rv-label ${isGood(rating) ? 'good' : 'bad'}`}>{LABELS[rating]}</div>}
      {rating > 0 && (
        <>
          <div className="rv-q">{isGood(rating) ? 'Apa yang membuat Anda puas?' : 'Apa yang perlu diperbaiki?'}{needTopic && <span> (Minimal pilih 1 topik)</span>}</div>
          <div className="rv-chips">
            {(isGood(rating) ? GOOD : BAD).map(t => (
              <button key={t} type="button" aria-pressed={topics.includes(t)} className={`rv-chip ${topics.includes(t) ? 'on' : ''}`} onClick={() => toggle(t)}>{t}</button>
            ))}
          </div>
          <label className="rv-q" htmlFor={`${id}-c`}>Ada masukan agar layanan lebih baik lagi?</label>
          <textarea id={`${id}-c`} className="form-input" rows={3} maxLength={maxComment} value={comment}
            placeholder="Ceritakan pengalaman Anda tentang pesanan ini" onChange={e => onComment(e.target.value)} />
          <div className="rv-count">{comment.length} / {maxComment}</div>
        </>
      )}
    </>
  );
}
