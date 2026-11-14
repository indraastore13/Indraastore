// Kerangka abu yang berdenyut selagi data dimuat (pengganti layar kosong). Tanpa gradient.
type Kind = 'acc' | 'testi' | 'order';

function Card({ kind }: { kind: Kind }) {
  if (kind === 'acc') {
    return (
      <div className="skel-card" aria-hidden="true">
        <div className="skel skel-img" />
        <div className="skel skel-line w-80" />
        <div className="skel skel-line w-40" />
        <div className="skel skel-line w-60" />
      </div>
    );
  }
  if (kind === 'testi') {
    return (
      <div className="skel-card" aria-hidden="true">
        <div className="skel skel-line w-40" />
        <div className="skel skel-line w-100" />
        <div className="skel skel-line w-80" />
        <div className="skel skel-line w-60" />
      </div>
    );
  }
  return (
    <div className="skel-card skel-order" aria-hidden="true">
      <div className="skel-col">
        <div className="skel skel-line w-60" />
        <div className="skel skel-line w-40" />
      </div>
      <div className="skel skel-pill" />
    </div>
  );
}

export default function SkeletonCards({ kind, count = 4 }: { kind: Kind; count?: number }) {
  return <>{Array.from({ length: count }, (_, i) => <Card key={i} kind={kind} />)}</>;
}
