import { House, Calendar, BookOpen, Highlighter, User } from 'lucide-react'

interface BottomNavProps {
  active: 'home' | 'read' | 'bible' | 'highlights' | 'profile'
  onChange: (tab: 'home' | 'read' | 'bible' | 'highlights' | 'profile') => void
  lang: 'de' | 'fr' | 'en'
}

export function BottomNav({ active, onChange, lang }: BottomNavProps) {
  const items: {
    key: 'home' | 'read' | 'bible' | 'highlights' | 'profile'
    Icon: typeof House
    label: string
  }[] = [
    { key: 'home', Icon: House, label: lang === 'de' ? 'Start' : lang === 'fr' ? 'Accueil' : 'Home' },
    { key: 'read', Icon: Calendar, label: lang === 'de' ? 'Lesen' : lang === 'fr' ? 'Lire' : 'Read' },
    { key: 'bible', Icon: BookOpen, label: lang === 'de' ? 'Bibel' : lang === 'fr' ? 'Bible' : 'Bible' },
    { key: 'highlights', Icon: Highlighter, label: lang === 'de' ? 'Markierungen' : lang === 'fr' ? 'Surlignages' : 'Highlights' },
    { key: 'profile', Icon: User, label: lang === 'de' ? 'Profil' : lang === 'fr' ? 'Profil' : 'Profile' },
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
        boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
        zIndex: 100,
      }}
    >
      {items.map(item => {
        const isActive = active === item.key
        const Icon = item.Icon
        return (
          <button
            key={item.key}
            onClick={() => onChange(item.key)}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 3,
              padding: '6px 2px',
              background: isActive ? 'var(--primary)' : 'transparent',
              color: isActive ? 'white' : 'var(--text-muted)',
              border: 'none',
              borderRadius: 12,
              cursor: 'pointer',
              fontSize: 10,
              fontWeight: isActive ? 600 : 400,
              transition: 'background 0.2s ease, color 0.2s ease',
              minWidth: 0,
            }}
          >
            <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
              {item.label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}