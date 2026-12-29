interface BottomNavProps {
  active: 'home' | 'read' | 'bible' | 'highlights' | 'profile'
  onChange: (tab: 'home' | 'read' | 'bible' | 'highlights' | 'profile') => void
  lang: 'de' | 'fr' | 'en'
}

export function BottomNav({ active, onChange, lang }: BottomNavProps) {
  const items: {
    key: 'home' | 'read' | 'bible' | 'highlights' | 'profile'
    icon: string
    label: string
  }[] = [
    { key: 'home', icon: '🏠', label: lang === 'de' ? 'Start' : lang === 'fr' ? 'Accueil' : 'Home' },
    { key: 'read', icon: '📅', label: lang === 'de' ? 'Lesen' : lang === 'fr' ? 'Lire' : 'Read' },
    { key: 'bible', icon: '📖', label: lang === 'de' ? 'Bibel' : lang === 'fr' ? 'Bible' : 'Bible' },
    { key: 'highlights', icon: '🖍️', label: lang === 'de' ? 'Markierungen' : lang === 'fr' ? 'Surlignages' : 'Highlights' },
    { key: 'profile', icon: '👤', label: lang === 'de' ? 'Profil' : lang === 'fr' ? 'Profil' : 'Profile' },
  ]

  return (
    <nav
      className="bottom-nav"
      style={{
        position: 'fixed',
        bottom: 8,
        left: '50%',
        transform: 'translateX(-50%)',
        maxWidth: 560,
        width: 'calc(100% - 24px)',
        background: 'var(--card-bg)',
        border: '1px solid var(--border)',
        borderRadius: 20,
        display: 'flex',
        justifyContent: 'space-around',
        alignItems: 'center',
        padding: '6px 6px',
        boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
        zIndex: 100,
      }}
    >
      {items.map(item => {
        const isActive = active === item.key
        return (
          <button
            key={item.key}
            onClick={() => onChange(item.key)}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 2,
              padding: '6px 2px',
              background: isActive ? 'var(--primary)' : 'transparent',
              color: isActive ? 'white' : 'var(--text-muted)',
              border: 'none',
              borderRadius: 12,
              cursor: 'pointer',
              fontSize: 10,
              fontWeight: isActive ? 600 : 400,
              transition: 'background 0.2s ease',
              minWidth: 0,
            }}
          >
            <span style={{ fontSize: 18 }}>{item.icon}</span>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
              {item.label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}