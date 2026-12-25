import type { ReactNode } from 'react'

interface LegalPageLayoutProps {
  lang: 'de' | 'fr' | 'en'
  title: string
  children: ReactNode
}

export function LegalPageLayout({ lang, title, children }: LegalPageLayoutProps) {
  const backLabel = lang === 'de' ? 'Zurück' : lang === 'fr' ? 'Retour' : 'Back'

  return (
    <div className="app-container">
      <div style={{ maxWidth: 720, margin: '0 auto' }}>
        <a
          href="/"
          className="select-input"
          style={{
            display: 'inline-block',
            textDecoration: 'none',
            marginBottom: 16,
            cursor: 'pointer',
          }}
        >
          ← {backLabel}
        </a>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>{title}</h2>
          {children}
        </div>
      </div>
    </div>
  )
}