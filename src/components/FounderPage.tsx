export function FounderPage({ lang }: { lang: 'de' | 'fr' | 'en' }) {
  const t = {
    de: {
      title: 'Über den Gründer',
      body: 'Entwickelt von Hervé Roland Mpoka (MMpoka). Kontakt über LinkedIn:',
    },
    fr: {
      title: 'À propos du fondateur',
      body: 'Développé par Hervé Roland Mpoka (MMpoka). Contact via LinkedIn :',
    },
    en: {
      title: 'About the Founder',
      body: 'Developed by Hervé Roland Mpoka (MMpoka). Contact via LinkedIn:',
    },
  }[lang]

  return (
    <div className="card" style={{ maxWidth: 720, margin: '0 auto' }}>
      <h2>{t.title}</h2>
      <p>{t.body}</p>
      <p>
        <a
          href="https://www.linkedin.com/in/herv%C3%A9-roland-mpoka-mayo/"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: 'var(--primary)' }}
        >
          linkedin.com/in/hervé-roland-mpoka-mayo
        </a>
      </p>
    </div>
  )
}