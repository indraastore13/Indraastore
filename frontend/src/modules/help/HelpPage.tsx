import { useEffect } from 'react';
import { SUPPORT_EMAIL } from '@/core/config';
import { useApp } from '@/core/context';
import { addJsonLd } from '@/core/lib/seo';
import { mailUrl } from '@/core/lib/contact';
import { FAQ, SAFE_TIPS } from './content';

export default function HelpPage() {
  const { navigate } = useApp();

  // Data terstruktur FAQ supaya pertanyaan bisa tampil sebagai hasil kaya di mesin pencari.
  useEffect(() => addJsonLd('faq', {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: FAQ.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }), []);

  return (
    <div className="orders-page">
      <h1 className="page-title">Bantuan</h1>
      <div className="page-subtitle">Pertanyaan yang sering diajukan dan tips bertransaksi aman.</div>

      <div className="help-contact">
        <div>
          <div className="help-contact-title">Email resmi Indraa Store</div>
          <div className="help-contact-num">{SUPPORT_EMAIL}</div>
        </div>
        <a className="btn-primary help-contact-btn" href={mailUrl('Bantuan Indraa Store', 'Halo Indraa Store, saya butuh bantuan.')}>Kirim Email</a>
      </div>

      <div className="admin-h2" style={{ marginTop: '2rem' }}>Tips bertransaksi aman</div>
      <ul className="safe-list">{SAFE_TIPS.map(t => <li key={t}>{t}</li>)}</ul>

      <div className="admin-h2">Pertanyaan umum</div>
      <div className="faq">
        {FAQ.map(f => (
          <details className="faq-item" key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>

      <div className="help-cta">
        <button className="btn-secondary" onClick={() => navigate('services')}>Lihat Layanan</button>
        <button className="btn-secondary" onClick={() => navigate('accounts')}>Lihat Akun</button>
      </div>
    </div>
  );
}
