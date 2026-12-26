import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const API_BASE = 'https://bible.helloao.org/api'

const TRANSLATIONS: Record<'de' | 'fr' | 'en', string> = {
  de: 'deu_sch',
  fr: 'fra_lsg',
  en: 'BSB',
}

const COLORS: { key: string; label: string; hex: string }[] = [
  { key: 'yellow', label: 'Gelb', hex: '#fef08a' },
  { key: 'green', label: 'Grün', hex: '#bbf7d0' },
  { key: 'red', label: 'Rot', hex: '#fecaca' },
  { key: 'blue', label: 'Blau', hex: '#bfdbfe' },
  { key: 'brown', label: 'Braun', hex: '#e7c9a9' },
]

interface Props {
  lang: 'de' | 'fr' | 'en'
  bookId: string
  chapter: number
  bookLabel: string
  userId: string | null
}

export function ChapterText({ lang, bookId, chapter, bookLabel, userId }: Props) {
  const [verses, setVerses] = useState<{ number: number; text: string }[]>([])
  const [highlights, setHighlights] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showColorsFor, setShowColorsFor] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`${API_BASE}/${TRANSLATIONS[lang]}/${bookId}/${chapter}.json`)
        if (!res.ok) throw new Error('HTTP ' + res.status)
        const data = await res.json()
        const content = data?.chapter?.content || []
        const vs = content
          .filter((c: any) => c.type === 'verse' && c.content)
          .map((c: any) => ({
            number: c.number,
            text: c.content
              .map((p: any) => (typeof p === 'string' ? p : p?.text || ''))
              .join(''),
          }))
        if (!cancelled) setVerses(vs)
      } catch (e: any) {
        if (!cancelled) setError('Text konnte nicht geladen werden: ' + e.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [lang, bookId, chapter])

  useEffect(() => {
    if (!userId) { setHighlights({}); return }
    supabase
      .from('verse_highlights')
      .select('verse, color')
      .eq('user_id', userId)
      .eq('book_id', bookId)
      .eq('chapter', chapter)
      .then(({ data }) => {
        const map: Record<number, string> = {}
        data?.forEach((h: any) => { map[h.verse] = h.color })
        setHighlights(map)
      })
  }, [userId, bookId, chapter])

  async function toggleHighlight(verse: number, color: string) {
    if (!userId) return
    const current = highlights[verse]
    if (current === color) {
      await supabase
        .from('verse_highlights')
        .delete()
        .match({ user_id: userId, book_id: bookId, chapter, verse })
      setHighlights(prev => { const n = { ...prev }; delete n[verse]; return n })
    } else {
      await supabase
        .from('verse_highlights')
        .upsert({
          user_id: userId,
          book_id: bookId,
          chapter,
          verse,
          color,
        }, { onConflict: 'user_id,book_id,chapter,verse' })
      setHighlights(prev => ({ ...prev, [verse]: color }))
    }
    setShowColorsFor(null)
  }

  function copyVerse(v: { number: number; text: string }) {
    const txt = `${v.text} (${bookLabel} ${chapter}:${v.number})`
    navigator.clipboard.writeText(txt)
  }

  if (loading) return <div style={{ padding: 12 }}>Lade Kapitel …</div>
  if (error) return <div style={{ padding: 12, color: '#c00' }}>{error}</div>

  return (
    <div style={{ marginTop: 16 }}>
      <h3 style={{ margin: '0 0 8px 0' }}>{bookLabel} {chapter}</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {verses.map(v => {
          const colorKey = highlights[v.number]
          const colorHex = COLORS.find(c => c.key === colorKey)?.hex

          return (
            <div key={v.number} style={{ display: 'flex', flexDirection: 'column' }}>
              {/* Obere Zeile: Versnummer + Tools (Farbe, Kopieren) */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 4,
                }}
              >
                <span style={{ fontWeight: 700, minWidth: 24 }}>{v.number}.</span>

                <button
                  onClick={() => setShowColorsFor(showColorsFor === v.number ? null : v.number)}
                  style={{ cursor: 'pointer', background: 'none', border: 'none', fontSize: 14 }}
                  title="Markieren"
                >
                  🎨
                </button>

                <button
                  onClick={() => copyVerse(v)}
                  style={{ cursor: 'pointer', background: 'none', border: 'none', fontSize: 14 }}
                  title="Kopieren"
                >
                  📋
                </button>

                {/* Farbauswahl: erscheint in der oberen Zeile */}
                {showColorsFor === v.number && (
                  <div style={{ display: 'flex', gap: 4, marginLeft: 4 }}>
                    {COLORS.map(c => (
                      <button
                        key={c.key}
                        onClick={() => toggleHighlight(v.number, c.key)}
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          background: c.hex,
                          border: colorKey === c.key ? '2px solid var(--primary)' : '1px solid #999',
                          cursor: 'pointer',
                        }}
                        title={c.label}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Textzeile – bleibt stabil, egal ob Farbauswahl offen */}
              <div
                style={{
                  padding: '4px 6px',
                  background: colorHex || 'transparent',
                  borderRadius: 6,
                  color: colorHex ? '#1f2937' : 'var(--text)',
                  lineHeight: 1.5,
                }}
              >
                {v.text}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}