import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { ApiClient, BibleClient } from '@youversion/platform-core'

const apiClient = new ApiClient({ appKey: import.meta.env.VITE_YOUVERSION_APP_KEY })
const bibleClient = new BibleClient(apiClient)

// Version-IDs: DE = HFA (73), FR = LSG (93), EN = NIV (111)
const VERSION_IDS: Record<'de' | 'fr' | 'en', number> = {
  de: 73,   // Hoffnung für Alle
  fr: 93,   // Bible Segond 1910 (LSG)
  en: 111,  // New International Version 2011 (NIV)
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

/**
 * Parst YouVersion-HTML in Verse.
 * Die API liefert: <span class="yv-v" v="1"><span class="yv-vlbl">1 </span>Text...</span>
 */
function parseVersesFromHtml(html: string): { number: number; text: string }[] {
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')

  const verseSpans = doc.querySelectorAll('span.yv-v')
  const verses: { number: number; text: string }[] = []

  verseSpans.forEach(span => {
    const numAttr = span.getAttribute('v')
    if (!numAttr) return
    const num = Number(numAttr)
    if (isNaN(num)) return

    const clone = span.cloneNode(true) as HTMLElement
    const label = clone.querySelector('.yv-vlbl')
    if (label) label.remove()

    const text = clone.textContent?.replace(/\s+/g, ' ').trim() || ''
    if (text) verses.push({ number: num, text })
  })

  return verses
}

export function ChapterText({ lang, bookId, chapter, bookLabel, userId }: Props) {
  const [verses, setVerses] = useState<{ number: number; text: string }[]>([])
  const [highlights, setHighlights] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showColorsFor, setShowColorsFor] = useState<number | null>(null)
  const [attribution, setAttribution] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const versionId = VERSION_IDS[lang]
        const display = await bibleClient.getPassageDisplay({
          versionId,
          passageId: `${bookId}.${chapter}`,
          includeHeadings: false,
          includeNotes: false,
        })

        const parsed = parseVersesFromHtml(display.html)
        if (!cancelled) {
          setVerses(parsed)
          setAttribution(display.attribution?.text ?? null)
        }
      } catch (e: any) {
        if (!cancelled) setError('Text konnte nicht geladen werden: ' + (e?.message ?? e))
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

  async function toggleHighlight(verse: number, text: string, color: string) {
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
          verse_text: text,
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

  const heading = bookLabel.endsWith(` ${chapter}`)
    ? bookLabel
    : `${bookLabel} ${chapter}`

  return (
    <div style={{ marginTop: 16 }}>
      <h3 style={{ margin: '0 0 8px 0' }}>{heading}</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {verses.map(v => {
          const colorKey = highlights[v.number]
          const colorHex = COLORS.find(c => c.key === colorKey)?.hex

          return (
            <div key={v.number} style={{ display: 'flex', flexDirection: 'column' }}>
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

                {showColorsFor === v.number && (
                  <div style={{ display: 'flex', gap: 4, marginLeft: 4 }}>
                    {COLORS.map(c => (
                      <button
                        key={c.key}
                        onClick={() => toggleHighlight(v.number, v.text, c.key)}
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

      {attribution && (
        <div style={{ marginTop: 12, fontSize: 11, color: 'var(--text-muted)' }}>
          {attribution}
        </div>
      )}
    </div>
  )
}