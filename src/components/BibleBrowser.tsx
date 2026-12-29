import { useState } from 'react'
import { BOOKS, BibleAudioPlayer } from './BibleAudioPlayer'
import { ChapterText } from './ChapterText'

interface BibleBrowserProps {
  lang: 'de' | 'fr' | 'en'
  userId: string | null
}

// Kapitelanzahl pro Buch (vereinfacht – die meisten Bücher haben 1–50 Kapitel)
const CHAPTER_COUNTS: Record<string, number> = {
  GEN: 50, EXO: 40, LEV: 27, NUM: 36, DEU: 34, JOS: 24, JDG: 21, RUT: 4,
  '1SA': 31, '2SA': 24, '1KI': 22, '2KI': 25, '1CH': 29, '2CH': 36,
  EZR: 10, NEH: 13, EST: 10, JOB: 42, PSA: 150, PRO: 31, ECC: 12,
  SNG: 8, ISA: 66, JER: 52, LAM: 5, EZK: 48, DAN: 12, HOS: 14,
  JOL: 3, AMO: 9, OBA: 1, JON: 4, MIC: 7, NAM: 3, HAB: 3, ZEP: 3,
  HAG: 2, ZEC: 14, MAL: 4, MAT: 28, MRK: 16, LUK: 24, JHN: 21,
  ACT: 28, ROM: 16, '1CO': 16, '2CO': 13, GAL: 6, EPH: 6, PHP: 4,
  COL: 4, '1TH': 5, '2TH': 3, '1TI': 6, '2TI': 4, TIT: 3, PHM: 1,
  HEB: 13, JAS: 5, '1PE': 5, '2PE': 3, '1JN': 5, '2JN': 1, '3JN': 1,
  JUD: 1, REV: 22,
}

function bookNameForLang(bookId: string, lang: 'de' | 'fr' | 'en'): string {
  const b = BOOKS.find(x => x.id === bookId)
  if (!b) return bookId
  if (typeof b.name === 'string') return b.name
  return b.name[lang] ?? b.name.en
}

export function BibleBrowser({ lang, userId }: BibleBrowserProps) {
  const [bookId, setBookId] = useState('GEN')
  const [chapter, setChapter] = useState(1)

  const maxChapters = CHAPTER_COUNTS[bookId] ?? 50
  const bookLabel = bookNameForLang(bookId, lang)

  return (
    <div>
      {/* Auswahl: Buch + Kapitel */}
      <div className="card" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <label style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          {lang === 'de' ? 'Buch' : lang === 'fr' ? 'Livre' : 'Book'}:
        </label>
        <select
          className="select-input"
          value={bookId}
          onChange={(e) => { setBookId(e.target.value); setChapter(1) }}
        >
          {BOOKS.map(b => (
            <option key={b.id} value={b.id}>{bookNameForLang(b.id, lang)}</option>
          ))}
        </select>

        <label style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          {lang === 'de' ? 'Kapitel' : lang === 'fr' ? 'Chapitre' : 'Chapter'}:
        </label>
        <input
          type="number"
          className="select-input"
          min={1}
          max={maxChapters}
          value={chapter}
          onChange={(e) => setChapter(Math.max(1, Math.min(maxChapters, Number(e.target.value))))}
          style={{ width: 80 }}
        />
      </div>

      {/* Audio für das gewählte Kapitel */}
      <div className="card">
        <BibleAudioPlayer lang={lang} bookId={bookId} chapter={chapter} />
      </div>

      {/* Kapiteltext (Verse + Markieren + Kopieren) */}
      <div className="card">
        <ChapterText
          lang={lang}
          bookId={bookId}
          chapter={chapter}
          bookLabel={bookLabel}
          userId={userId}
        />
      </div>
    </div>
  )
}