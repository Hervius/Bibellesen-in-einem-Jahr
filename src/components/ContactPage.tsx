export function ContactPage({ lang }: { lang: 'de' | 'fr' | 'en' }) {
  const t = {
    de: {
      title: 'Kontakt',
      body: 'Schreib uns eine E-Mail oder kontaktiere uns über LinkedIn:',
    },
    fr: {
      title: 'Contact',
      body: 'Écrivez-nous un e-mail ou contactez-nous via LinkedIn :',
    },
    en: {
      title: 'Contact',
      body: 'Send us an email or contact us via LinkedIn:',
    },
  }[lang]

  return (
    <div className="card" style={{ maxWidth: 720, margin: '0 auto' }}>
      <h2>{t.title}</h2>
      <p>{t.body}</p>
      <p>
        <a href="mailto:hervemayo007@gmail.com" style={{ color: 'var(--primary)' }}>
          hervemayo007@gmail.com
        </a>
      </p>
      <p>
        <a
          href="https://www.linkedin.com/in/herv%C3%A9-roland-mpoka-mayo/"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: 'var(--primary)' }}
        >
          LinkedIn
        </a>
      </p>
    </div>
  )
}