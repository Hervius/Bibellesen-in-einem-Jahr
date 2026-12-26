import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { BOOKS } from './BibleAudioPlayer'

const COLORS: Record<string, string> = {
  yellow: '#fef08a',
  green: '#bbf7d0',
  red: '#fecaca',
  blue: '#bfdbfe',
  brown: '#e7c9a9',
}

interface Highlight {
  book_id: string
  chapter: number
  verse: number
  color: string
  verse_text: string | null
}

interface MyHighlightsProps {
  lang: 'de' | 'fr' | 'en'
  userId: string | null
  onBack: () => void
}

function bookNameForLang(bookId: string, lang: 'de' | 'fr' | 'en'): string {
  const b = BOOKS.find(x => x.id === bookId)
  if (!b) return bookId
  if (typeof b.name === 'string') return b.name
  return b.name[lang] ?? b.name.en
}

export function MyHighlights({ lang, userId, onBack }: MyHighlightsProps) {
  const [highlights, setHighlights] = useState<Highlight[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) {
      setHighlights([])
      setLoading(false)
      return
    }
    supabase
      .from('verse_highlights')
      .select('book_id, chapter, verse, color, verse_text')
      .eq('user_id', userId)
      .order('book_id')
      .order('chapter')
      .order('verse')
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setHighlights((data as Highlight[]) ?? [])
        setLoading(false)
      })
  }, [userId])

  const grouped = highlights.reduce<Record<string, Highlight[]>>((acc, h) => {
    const key = `${h.book_id}.${h.chapter}`
    if (!acc[key]) acc[key] = []
    acc[key].push(h)
    return acc
  }, {})

  const labels = {
    de: {
      title: 'Meine Markierungen',
      back: 'Zurück',
      empty: 'Noch keine Markierungen. Markiere Verse in einem Kapitel mit 🎨.',
      login: 'Bitte melde dich an, um deine Markierungen zu sehen.',
    },
    fr: {
      title: 'Mes surlignages',
      back: 'Retour',
      empty: 'Aucun surlignage. Marque des versets dans un chapitre avec 🎨.',
      login: 'Connecte-toi pour voir tes surlignages.',
    },
    en: {
      title: 'My Highlights',
      back: 'Back',
      empty: 'No highlights yet. Highlight verses in a chapter with 🎨.',
      login: 'Please sign in to see your highlights.',
    },
  }[lang]

  if (loading) return <div style={{ padding: 12 }}>Lade …</div>
  if (error) return <div style={{ padding: 12, color: '#c00' }}>Fehler: {error}</div>

  return (
    <div className="card" style={{ maxWidth: 720, margin: '0 auto' }}>
      <button className="select-input" onClick={onBack} style={{ cursor: 'pointer', marginBottom: 12 }}>
        ← {labels.back}
      </button>

      <h2 style={{ marginTop: 0 }}>{labels.title}</h2>

      {!userId && <div style={{ padding: 12 }}>{labels.login}</div>}
      {userId && highlights.length === 0 && <div style={{ padding: 12 }}>{labels.empty}</div>}

      {Object.entries(grouped).map(([key, items]) => {
        const [bookId, chapterStr] = key.split('.')
        const chapter = Number(chapterStr)
        const bookName = bookNameForLang(bookId, lang)

        return (
          <div key={key} style={{ marginBottom: 16 }}>
            <h3 style={{ margin: '0 0 6px 0', fontSize: 15 }}>
              {bookName} {chapter}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {items.map(h => (
                <div
                  key={`${h.book_id}-${h.chapter}-${h.verse}`}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                    padding: '6px 8px',
                    borderRadius: 6,
                    background: COLORS[h.color] || 'transparent',
                    color: COLORS[h.color] ? '#1f2937' : 'var(--text)',
                  }}
                >
                  <span style={{ fontWeight: 700, minWidth: 30 }}>{h.verse}.</span>
                  <span style={{ fontSize: 14, lineHeight: 1.5 }}>{h.verse_text || ''}</span>
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}