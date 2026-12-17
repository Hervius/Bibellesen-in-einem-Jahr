import { useEffect, useState } from 'react'

const API_BASE = 'https://bible.helloao.org/api'

// Übersetzungen für Text (DE/FR/EN)
const TRANSLATIONS: Record<'de' | 'fr' | 'en', string> = {
  de: 'deu_sch',   // Schlachter
  fr: 'fra_lsg',   // Louis Segond
  en: 'BSB',       // Berean Standard Bible
}

const BOOK_NAME_MAP: Record<string, { de: string; fr: string; en: string }> = {
  GEN: { de: '1. Mose', fr: 'Genèse', en: 'Genesis' },
  EXO: { de: '2. Mose', fr: 'Exode', en: 'Exodus' },
  LEV: { de: '3. Mose', fr: 'Lévitique', en: 'Leviticus' },
  NUM: { de: '4. Mose', fr: 'Nombres', en: 'Numbers' },
  DEU: { de: '5. Mose', fr: 'Deutéronome', en: 'Deuteronomy' },
  JOS: { de: 'Josua', fr: 'Josué', en: 'Joshua' },
  JDG: { de: 'Richter', fr: 'Juges', en: 'Judges' },
  RUT: { de: 'Rut', fr: 'Ruth', en: 'Ruth' },
  '1SA': { de: '1. Samuel', fr: '1 Samuel', en: '1 Samuel' },
  '2SA': { de: '2. Samuel', fr: '2 Samuel', en: '2 Samuel' },
  '1KI': { de: '1. Könige', fr: '1 Rois', en: '1 Kings' },
  '2KI': { de: '2. Könige', fr: '2 Rois', en: '2 Kings' },
  '1CH': { de: '1. Chronik', fr: '1 Chroniques', en: '1 Chronicles' },
  '2CH': { de: '2. Chronik', fr: '2 Chroniques', en: '2 Chronicles' },
  EZR: { de: 'Esra', fr: 'Esdras', en: 'Ezra' },
  NEH: { de: 'Nehemia', fr: 'Néhémie', en: 'Nehemiah' },
  EST: { de: 'Ester', fr: 'Esther', en: 'Esther' },
  JOB: { de: 'Hiob', fr: 'Job', en: 'Job' },
  PSA: { de: 'Psalm', fr: 'Psaumes', en: 'Psalm' },
  PRO: { de: 'Sprüche', fr: 'Proverbes', en: 'Proverbs' },
  ECC: { de: 'Prediger', fr: 'Ecclésiaste', en: 'Ecclesiastes' },
  SNG: { de: 'Hoheslied', fr: 'Cantique des Cantiques', en: 'Song of Songs' },
  ISA: { de: 'Jesaja', fr: 'Ésaïe', en: 'Isaiah' },
  JER: { de: 'Jeremia', fr: 'Jérémie', en: 'Jeremiah' },
  LAM: { de: 'Klagelieder', fr: 'Lamentations', en: 'Lamentations' },
  EZK: { de: 'Ezechiel', fr: 'Ézéchiel', en: 'Ezekiel' },
  DAN: { de: 'Daniel', fr: 'Daniel', en: 'Daniel' },
  HOS: { de: 'Hosea', fr: 'Osée', en: 'Hosea' },
  JOL: { de: 'Joel', fr: 'Joël', en: 'Joel' },
  AMO: { de: 'Amos', fr: 'Amos', en: 'Amos' },
  OBA: { de: 'Obadja', fr: 'Abdias', en: 'Obadiah' },
  JON: { de: 'Jona', fr: 'Jonas', en: 'Jonah' },
  MIC: { de: 'Micha', fr: 'Michée', en: 'Micah' },
  NAM: { de: 'Nahum', fr: 'Nahum', en: 'Nahum' },
  HAB: { de: 'Habakuk', fr: 'Habaquq', en: 'Habakkuk' },
  ZEP: { de: 'Zefanja', fr: 'Sophonie', en: 'Zephaniah' },
  HAG: { de: 'Haggai', fr: 'Aggée', en: 'Haggai' },
  ZEC: { de: 'Sacharja', fr: 'Zacharie', en: 'Zechariah' },
  MAL: { de: 'Maleachi', fr: 'Malachie', en: 'Malachi' },
  MAT: { de: 'Matthäus', fr: 'Matthieu', en: 'Matthew' },
  MRK: { de: 'Markus', fr: 'Marc', en: 'Mark' },
  LUK: { de: 'Lukas', fr: 'Luc', en: 'Luke' },
  JHN: { de: 'Johannes', fr: 'Jean', en: 'John' },
  ACT: { de: 'Apostelgeschichte', fr: 'Actes', en: 'Acts' },
  ROM: { de: 'Römer', fr: 'Romains', en: 'Romans' },
  '1CO': { de: '1. Korinther', fr: '1 Corinthiens', en: '1 Corinthians' },
  '2CO': { de: '2. Korinther', fr: '2 Corinthiens', en: '2 Corinthians' },
  GAL: { de: 'Galater', fr: 'Galates', en: 'Galatians' },
  EPH: { de: 'Epheser', fr: 'Éphésiens', en: 'Ephesians' },
  PHP: { de: 'Philipper', fr: 'Philippiens', en: 'Philippians' },
  COL: { de: 'Kolosser', fr: 'Colossiens', en: 'Colossians' },
  '1TH': { de: '1. Thessalonicher', fr: '1 Thessaloniciens', en: '1 Thessalonians' },
  '2TH': { de: '2. Thessalonicher', fr: '2 Thessaloniciens', en: '2 Thessalonians' },
  '1TI': { de: '1. Timotheus', fr: '1 Timothée', en: '1 Timothy' },
  '2TI': { de: '2. Timotheus', fr: '2 Timothée', en: '2 Timothy' },
  TIT: { de: 'Titus', fr: 'Tite', en: 'Titus' },
  PHM: { de: 'Philemon', fr: 'Philémon', en: 'Philemon' },
  HEB: { de: 'Hebräer', fr: 'Hébreux', en: 'Hebrews' },
  JAS: { de: 'Jakobus', fr: 'Jacques', en: 'James' },
  '1PE': { de: '1. Petrus', fr: '1 Pierre', en: '1 Peter' },
  '2PE': { de: '2. Petrus', fr: '2 Pierre', en: '2 Peter' },
  '1JN': { de: '1. Johannes', fr: '1 Jean', en: '1 John' },
  '2JN': { de: '2. Johannes', fr: '2 Jean', en: '2 John' },
  '3JN': { de: '3. Johannes', fr: '3 Jean', en: '3 John' },
  JUD: { de: 'Judas', fr: 'Jude', en: 'Jude' },
  REV: { de: 'Offenbarung', fr: 'Apocalypse', en: 'Revelation' }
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

      try {
        // 1. Alle "verse of the day"-Kandidaten laden
        const listRes = await fetch(`${API_BASE}/d/verse-of-the-day/verses.json`)
        if (!listRes.ok) throw new Error('HTTP ' + listRes.status)
        const listData = await listRes.json()
        const allVerses = listData?.verses || []

        if (allVerses.length === 0) {
          if (!cancelled) setLoading(false)
          return
        }

        // 2. Deterministisch einen Vers für heute auswählen (Tag des Jahres)
        const today = new Date()
        const start = new Date(year, 0, 0)
        const dayOfYear = Math.floor((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
        const chosen = allVerses[dayOfYear % allVerses.length]

        // 3. Text des Verses aus der gewählten Übersetzung laden
        const translation = TRANSLATIONS[lang]
        const chapterRes = await fetch(`${API_BASE}/${translation}/${chosen.book}/${chosen.chapter}.json`)
        if (!chapterRes.ok) throw new Error('HTTP ' + chapterRes.status)
        const chapterData = await chapterRes.json()

        const content = chapterData?.chapter?.content || []
        const targetVerse = content.find(
          (c: any) => c.type === 'verse' && c.number === chosen.verse
        )

        if (!targetVerse) {
          if (!cancelled) setLoading(false)
          return
        }

        const text = targetVerse.content
          .map((part: any) => (typeof part === 'string' ? part : part?.text || ''))
          .join('')

        const bookName = BOOK_NAME_MAP[chosen.book]?.[lang] || chosen.book
        const ref = `${bookName} ${chosen.chapter}:${chosen.verse}`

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
      <h4 style={{ margin: '0 0 8px 0', fontSize: 14 }}>
        {lang === 'de' ? 'Wort des Tages' : lang === 'fr' ? 'Parole du jour' : 'Word of the Day'}
      </h4>
      <p style={{ fontStyle: 'italic', margin: 0, fontSize: 14, lineHeight: 1.5 }}>„{verse.text}"</p>
      <p style={{ margin: '6px 0 0 0', fontSize: 12, color: 'var(--text-muted)' }}>— {verse.ref}</p>
    </div>
  )
}