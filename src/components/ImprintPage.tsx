export function ImprintPage({ lang }: { lang: 'de' | 'fr' | 'en' }) {
  const t = {
    de: {
      title: 'Impressum',
      lines: [
        'Angaben gemäß § 5 TMG:',
        'Hervé Roland Mpoka',
        'E-Mail: hervemayo007@gmail.com',
      ],
    },
    fr: {
      title: 'Mentions légales',
      lines: [
        'Informations légales :',
        'Hervé Roland Mpoka',
        'E-Mail : hervemayo007@gmail.com',
      ],
    },
    en: {
      title: 'Imprint',
      lines: [
        'Legal information:',
        'Hervé Roland Mpoka',
        'Email: hervemayo007@gmail.com',
      ],
    },
  }[lang]

  return (
    <div className="card" style={{ maxWidth: 720, margin: '0 auto' }}>
      <h2>{t.title}</h2>
      {t.lines.map((l, i) => (
        <p key={i} style={{ margin: '4px 0' }}>{l}</p>
      ))}
    </div>
  )
}