export function AboutPage({ lang }: { lang: 'de' | 'fr' | 'en' }) {
  const t = {
    de: {
      title: 'Über die App',
      body: 'Bibelleseplan 2026 – eine kostenlose App, um die Bibel in einem Jahr zu lesen. Mit Fortschritt, Audio-Bibel (Hoffnung für Alle, Louis Segond, NIV) und Community-Ranking.',
    },
    fr: {
      title: "À propos de l'application",
      body: 'Plan de lecture 2026 – une application gratuite pour lire la Bible en un an. Avec progression, Bible audio (HFA, LSG, NIV) et classement communautaire.',
    },
    en: {
      title: 'About the App',
      body: 'Bible Reading Plan 2026 – a free app to read the Bible in a year. With progress, audio Bible (Hoffnung für Alle, Louis Segond, NIV) and community ranking.',
    },
  }[lang]

  return (
    <div className="card" style={{ maxWidth: 720, margin: '0 auto' }}>
      <h2>{t.title}</h2>
      <p>{t.body}</p>
    </div>
  )
}