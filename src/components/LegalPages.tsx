interface LegalPagesProps {
  lang: 'de' | 'fr' | 'en'
}

export function LegalPages({ lang }: LegalPagesProps) {
  const pages = {
    de: {
      about: 'Über die App',
      highlights: 'Meine Markierungen',
      founder: 'Über den Gründer',
      privacy: 'Datenschutz',
      contact: 'Kontakt',
      imprint: 'Impressum',
    },
    fr: {
      about: "À propos de l'application",
      highlights: 'Mes surlignages',
      founder: 'À propos du fondateur',
      privacy: 'Confidentialité',
      contact: 'Contact',
      imprint: 'Mentions légales',
    },
    en: {
      about: 'About the App',
      highlights: 'My Highlights',
      founder: 'About the Founder',
      privacy: 'Privacy Policy',
      contact: 'Contact',
      imprint: 'Imprint',
    },
  }[lang]

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', fontSize: 13, marginTop: 16 }}>
      <a href="/about" style={{ color: 'var(--primary)' }}>{pages.about}</a>
      <span>·</span>
      <a href="/highlights" style={{ color: 'var(--primary)' }}>{pages.highlights}</a>
      <span>·</span>
      <a href="/founder" style={{ color: 'var(--primary)' }}>{pages.founder}</a>
      <span>·</span>
      <a href="/privacy" style={{ color: 'var(--primary)' }}>{pages.privacy}</a>
      <span>·</span>
      <a href="/contact" style={{ color: 'var(--primary)' }}>{pages.contact}</a>
      <span>·</span>
      <a href="/imprint" style={{ color: 'var(--primary)' }}>{pages.imprint}</a>
    </div>
  )
}