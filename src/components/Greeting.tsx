interface GreetingProps {
  lang: 'de' | 'fr' | 'en'
  nickname?: string | null
}

export function Greeting({ lang, nickname }: GreetingProps) {
  const hour = new Date().getHours()
  let key: 'morning' | 'day' | 'evening' | 'night'
  if (hour >= 5 && hour < 11) key = 'morning'
  else if (hour >= 11 && hour < 17) key = 'day'
  else if (hour >= 17 && hour < 22) key = 'evening'
  else key = 'night'

  const labels = {
    de: {
      morning: 'Guten Morgen',
      day: 'Guten Tag',
      evening: 'Guten Abend',
      night: 'Gute Nacht',
    },
    fr: {
      morning: 'Bonjour',
      day: 'Bon après-midi',
      evening: 'Bonsoir',
      night: 'Bonne nuit',
    },
    en: {
      morning: 'Good morning',
      day: 'Good afternoon',
      evening: 'Good evening',
      night: 'Good night',
    },
  }[lang]

  return (
    <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--text)', marginBottom: 8 }}>
      {labels[key]}{nickname ? `, ${nickname}` : ''}!
    </div>
  )
}