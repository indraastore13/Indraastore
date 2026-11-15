import { useState } from 'react';
import { SUPPORT_EMAIL } from '@/core/config';
import { mailUrl } from '@/core/lib/contact';
import { LEGAL_UPDATED, PRIVACY, TERMS, type LegalSection } from './content';

type Tab = 'terms' | 'privacy';
const TABS: [Tab, string][] = [['terms', 'Syarat Layanan'], ['privacy', 'Kebijakan Privasi']];

function Sections({ list }: { list: LegalSection[] }) {
  return (
    <div className="faq">
      {list.map((s, i) => (
        <details className="faq-item" key={s.title} open={i === 0}>
          <summary>{s.title}</summary>
          <ul className="legal-list">{s.points.map(p => <li key={p}>{p}</li>)}</ul>
        </details>
      ))}
    </div>
  );
}

export default function LegalPage() {
  const [tab, setTab] = useState<Tab>('terms');
  return (
    <div className="orders-page">
      <h1 className="page-title">Syarat dan Privasi</h1>
      <div className="page-subtitle">Terakhir diperbarui {LEGAL_UPDATED}.</div>

      <div className="legal-tabs" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`legal-tab${tab === k ? ' active' : ''}`} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>

      <div key={tab}><Sections list={tab === 'terms' ? TERMS : PRIVACY} /></div>

      <div className="help-contact" style={{ marginTop: '2rem' }}>
        <div>
          <div className="help-contact-title">Ada pertanyaan atau permintaan data?</div>
          <div className="help-contact-num">{SUPPORT_EMAIL}</div>
        </div>
        <a className="btn-primary help-contact-btn" href={mailUrl('Pertanyaan Syarat dan Privasi', 'Halo Indraa Store, saya ingin bertanya tentang syarat dan privasi.')}>Kirim Email</a>
      </div>
    </div>
  );
}
