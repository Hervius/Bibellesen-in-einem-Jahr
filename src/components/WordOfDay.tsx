import { useEffect, useState } from 'react'
import readingPlan from '../data/readingPlan.json'

const API_BASE = 'https://bible.helloao.org/api'
const TRANSLATIONS: Record<'de' | 'fr' | 'en', string> = {
  de: 'deu_sch',
  fr: 'fra_lsg',
  en: 'BSB',
}

const BOOK_ID_MAP: Record<string, string> = {
  'Genesis': 'GEN', 'Exodus': 'EXO', 'Leviticus': 'LEV', 'Numbers': 'NUM',
  'Deuteronomy': 'DEU', 'Joshua': 'JOS', 'Judges': 'JDG', 'Ruth': 'RUT',
  '1 Samuel': '1SA', '2 Samuel': '2SA', '1 Kings': '1KI', '2 Kings': '2KI',
  '1 Chronicles': '1CH', '2 Chronicles': '2CH', 'Ezra': 'EZR', 'Nehemiah': 'NEH',
  'Esther': 'EST', 'Job': 'JOB', 'Psalm': 'PSA', 'Proverbs': 'PRO',
  'Ecclesiastes': 'ECC', 'Song of Songs': 'SNG', 'Isaiah': 'ISA', 'Jeremiah': 'JER',
  'Lamentations': 'LAM', 'Ezekiel': 'EZK', 'Daniel': 'DAN', 'Hosea': 'HOS',
  'Joel': 'JOL', 'Amos': 'AMO', 'Obadiah': 'OBA', 'Jonah': 'JON',
  'Micah': 'MIC', 'Nahum': 'NAM', 'Habakkuk': 'HAB', 'Zephaniah': 'ZEP',
  'Haggai': 'HAG', 'Zechariah': 'ZEC', 'Malachi': 'MAL', 'Matthew': 'MAT',
  'Mark': 'MRK', 'Luke': 'LUK', 'John': 'JHN', 'Acts': 'ACT',
  'Romans': 'ROM', '1 Corinthians': '1CO', '2 Corinthians': '2CO', 'Galatians': 'GAL',
  'Ephesians': 'EPH', 'Philippians': 'PHP', 'Colossians': 'COL',
  '1 Thessalonians': '1TH', '2 Thessalonians': '2TH', '1 Timothy': '1TI',
  '2 Timothy': '2TI', 'Titus': 'TIT', 'Philemon': 'PHM', 'Hebrews': 'HEB',
  'James': 'JAS', '1 Peter': '1PE', '2 Peter': '2PE', '1 John': '1JN',
  '2 John': '2JN', '3 John': '3JN', 'Jude': 'JUD', 'Revelation': 'REV',
}

interface WordOfDayProps {
  year: number
  lang: 'de' | 'fr' | 'en'
}

export function WordOfDay({ year, lang }: WordOfDayProps) {
  const [verse, setVerse] = useState<{ text: string; ref: string } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setVerse(null)

      const today = new Date()
      const start = new Date(year, 0, 0)
      const dayOfYear = Math.floor((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))

      // Passenden Plan-Eintrag für heute holen
      const planEntry = readingPlan[Math.min(dayOfYear - 1, readingPlan.length - 1)]
      if (!planEntry || dayOfYear < 1) {
        setLoading(false)
        return
      }

      const reading = planEntry.ot?.en || planEntry.nt?.en
      if (!reading) { setLoading(false); return }

      const first = reading.split(/[·;,-]/)[0].trim()
      const m = first.match(/^(.+?)\s+(\d+)/)
      if (!m) { setLoading(false); return }

      const bookId = BOOK_ID_MAP[m[1].trim()]
      const chapter = Number(m[2])
      if (!bookId) { setLoading(false); return }

      try {
        const res = await fetch(`${API_BASE}/${TRANSLATIONS[lang]}/${bookId}/${chapter}.json`)
        if (!res.ok) throw new Error('HTTP ' + res.status)
        const data = await res.json()

        const content = data?.chapter?.content || []
        const verses = content
          .filter((c: any) => c.type === 'verse' && c.content)
          .slice(0, 20) // erste 20 Verse betrachten

        if (verses.length === 0) { setLoading(false); return }

        // Deterministischer Index basierend auf Datum (Tag + Monat + Jahr)
        const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate()
        const idx = seed % Math.min(5, verses.length)
        const chosen = verses[idx]

        const text = chosen.content
          .map((part: any) => (typeof part === 'string' ? part : part?.text || ''))
          .join('')

        const bookName = planEntry.ot?.[lang]?.split(/\s+\d/)[0] || m[1]
        const ref = `${bookName} ${chapter}:${chosen.number || ''}`

        if (!cancelled) setVerse({ text, ref })
      } catch (e) {
        console.error('WordOfDay error:', e)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [year, lang])

  if (loading) return <div style={{ padding: 12, fontSize: 13 }}>Lade Wort des Tages …</div>
  if (!verse) return <div style={{ padding: 12, fontSize: 13, color: 'var(--text-muted)' }}>Kein Vers verfügbar.</div>

  return (
    <div style={{ padding: 8 }}>
      <h4 style={{ margin: '0 0 8px 0', fontSize: 14 }}>Wort des Tages</h4>
      <p style={{ fontStyle: 'italic', margin: 0, fontSize: 14, lineHeight: 1.5 }}>„{verse.text}"</p>
      <p style={{ margin: '6px 0 0 0', fontSize: 12, color: 'var(--text-muted)' }}>— {verse.ref}</p>
    </div>
  )
}