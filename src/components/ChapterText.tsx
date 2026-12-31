import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { ApiClient, BibleClient } from '@youversion/platform-core'
import { Highlighter, Copy, Check } from 'lucide-react'

const apiClient = new ApiClient({ appKey: import.meta.env.VITE_YOUVERSION_APP_KEY })
const bibleClient = new BibleClient(apiClient)

const VERSION_IDS: Record<'de' | 'fr' | 'en', number> = {
  de: 73,
  fr: 93,
  en: 111,
}

const ATTRIBUTION: Record<'de' | 'fr' | 'en', string> = {
  de: 'Hoffnung für Alle © Biblica',
  fr: 'Louis Segond 1910 © Public Domain',
  en: 'New International Version © Biblica',
}

const COLORS: { key: string; label: string; hex: string }[] = [
  { key: 'yellow', label: 'Gelb', hex: '#fde68a' },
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
  const [copiedVerse, setCopiedVerse] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const versionId = VERSION_IDS[lang]
        const passage: any = await bibleClient.getPassage(
          versionId,
          `${bookId}.${chapter}`,
          'html'
        )
        const html: string = typeof passage?.content === 'string' ? passage.content : ''
        const parsed = parseVersesFromHtml(html)
        if (!cancelled) setVerses(parsed)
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

  async function copyVerse(v: { number: number; text: string }) {
    const txt = `${v.text} (${bookLabel} ${chapter}:${v.number})`
    try {
      await navigator.clipboard.writeText(txt)
      setCopiedVerse(v.number)
      setTimeout(() => setCopiedVerse(null), 1500)
    } catch {
      // Fallback
    }
  }

  if (loading) return <div style={{ padding: 12, color: 'var(--text-muted)' }}>Kapitel wird geladen …</div>
  if (error) return <div style={{ padding: 12, color: 'var(--accent-red, #c00)' }}>{error}</div>

  const heading = bookLabel.endsWith(` ${chapter}`)
    ? bookLabel
    : `${bookLabel} ${chapter}`

  return (
    <div style={{ marginTop: 16, textAlign: 'left' }}>
      <h3 style={{ margin: '0 0 12px 0', textAlign: 'left' }}>{heading}</h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, textAlign: 'left' }}>
        {verses.map(v => {
          const colorKey = highlights[v.number]
          const colorHex = COLORS.find(c => c.key === colorKey)?.hex
          const isCopied = copiedVerse === v.number
          const isHighlighted = !!colorHex

          return (
            <div key={v.number} style={{ textAlign: 'left' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                <span
                  style={{
                    fontWeight: 700,
                    minWidth: 26,
                    fontFamily: 'Lora, Georgia, serif',
                    color: 'var(--primary)',
                    fontSize: 15,
                  }}
                >
                  {v.number}
                </span>

                <button
                  onClick={() => setShowColorsFor(showColorsFor === v.number ? null : v.number)}
                  title="Markieren"
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 2,
                    display: 'inline-flex',
                    alignItems: 'center',
                    color: colorKey ? 'var(--primary)' : 'var(--text-muted)',
                    opacity: colorKey ? 1 : 0.6,
                  }}
                >
                  <Highlighter size={15} strokeWidth={1.8} />
                </button>

                <button
                  onClick={() => copyVerse(v)}
                  title="Kopieren"
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 2,
                    display: 'inline-flex',
                    alignItems: 'center',
                    color: isCopied ? 'var(--primary)' : 'var(--text-muted)',
                    opacity: isCopied ? 1 : 0.6,
                  }}
                >
                  {isCopied ? <Check size={15} strokeWidth={2} /> : <Copy size={15} strokeWidth={1.8} />}
                </button>

                {showColorsFor === v.number && (
                  <div style={{ display: 'flex', gap: 6, marginLeft: 4 }}>
                    {COLORS.map(c => (
                      <button
                        key={c.key}
                        onClick={() => toggleHighlight(v.number, v.text, c.key)}
                        title={c.label}
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: 4,
                          background: c.hex,
                          border: colorKey === c.key ? '2px solid var(--primary)' : '1px solid rgba(0,0,0,0.15)',
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div
                style={{
                  fontFamily: 'Lora, Georgia, serif',
                  fontSize: 16,
                  lineHeight: 1.7,
                  padding: isHighlighted ? '6px 10px' : '2px 0',
                  borderRadius: 8,
                  color: isHighlighted ? '#1c1917' : 'var(--text)',
                  background: isHighlighted ? colorHex : 'transparent',
                  transition: 'background 0.2s ease, padding 0.2s ease',
                  textAlign: 'left',
                  width: '100%',
                  boxSizing: 'border-box',
                  display: 'block',
                }}
              >
                {v.text}
              </div>
            </div>
          )
        })}
      </div>

      <div style={{ marginTop: 16, fontSize: 11, color: 'var(--text-muted)', textAlign: 'left' }}>
        {ATTRIBUTION[lang]}
      </div>
    </div>
  )
}