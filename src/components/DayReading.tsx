import { useMemo, useState } from 'react'
import { BibleAudioPlayer, BOOKS, type AudioTrack } from './BibleAudioPlayer'
import { ChapterText } from './ChapterText'

interface DayReadingProps {
  lang: 'de' | 'fr' | 'en'
  day: number
  dateLabel: string
  ot: { de: string; fr: string; en: string } | null
  nt: { de: string; fr: string; en: string } | null
  isDone: boolean
  userId: string | null
  onAllRead: () => void
  onBack: () => void
}

const BOOK_ID_MAP: Record<string, string> = {
  'Genesis': 'GEN', 'Exodus': 'EXO', 'Leviticus': 'LEV', 'Numbers': 'NUM',
  'Deuteronomy': 'DEU', 'Joshua': 'JOS', 'Judges': 'JDG', 'Ruth': 'RUT',
  '1 Samuel': '1SA', '2 Samuel': '2SA', '1 Kings': '1KI', '2 Kings': '2KI',
  '1 Chronicles': '1CH', '2 Chronicles': '2CH', 'Ezra': 'EZR', 'Nehemiah': 'NEH',
  'Esther': 'EST', 'Job': 'JOB', 'Psalm': 'PSA', 'Psalms': 'PSA', 'Proverbs': 'PRO',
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
  '2 John': '2JN', '3 John': '3JN', 'Jude': 'JUD', 'Revelation': 'REV'
}

function bookNameForLang(bookId: string, lang: 'de' | 'fr' | 'en'): string {
  const b = BOOKS.find(x => x.id === bookId)
  if (!b) return bookId
  if (typeof b.name === 'string') return b.name
  return b.name[lang] ?? b.name.en
}

/**
 * Parst einen Lesungstext wie:
 *  - "1. Chronik 19 · Psalm 20; 65-67; 69-70"
 *  - "1. Samuel 18-19 · Psalm 11; 57"
 *  - "Esdras 7-10"
 * und liefert eine Liste von { bookId, chapter, label }.
 *
 * Wichtig: Wenn ein Teil keinen Buchnamen hat (z. B. "65-67"),
 * wird der Buchname des vorherigen Teils geerbt.
 */
function parseReading(reading: string | null, lang: 'de' | 'fr' | 'en'): AudioTrack[] {
  if (!reading) return []
  const result: AudioTrack[] = []

  // Teile an "·", ";", "," – aber Kapitelbereiche wie "65-67" bleiben zusammen
  const parts = reading.split(/[·;]/).map(s => s.trim()).filter(Boolean)

  let lastBookName: string | null = null
  let lastBookId: string | null = null

  for (const part of parts) {
    // Versuch: "Buch Kapitel(-Kapitel)?"
    const m = part.match(/^(.+?)\s+(\d+)(?:-(\d+))?/)
    if (m) {
      const bookName = m[1].trim()
      const bookId = BOOK_ID_MAP[bookName]
      if (!bookId) continue

      lastBookName = bookName
      lastBookId = bookId

      const start = Number(m[2])
      const end = m[3] ? Number(m[3]) : start
      const localizedBook = bookNameForLang(bookId, lang)
      for (let c = start; c <= end; c++) {
        result.push({ bookId, chapter: c, label: `${localizedBook} ${c}` })
      }
    } else {
      // Kein Buchname – z. B. "65-67" oder "69-70"
      const r = part.match(/^(\d+)(?:-(\d+))?/)
      if (r && lastBookId && lastBookName) {
        const start = Number(r[1])
        const end = r[2] ? Number(r[2]) : start
        const localizedBook = bookNameForLang(lastBookId, lang)
        for (let c = start; c <= end; c++) {
          result.push({ bookId: lastBookId, chapter: c, label: `${localizedBook} ${c}` })
        }
      }
    }
  }

  return result
}

export function DayReading({
  lang, day, dateLabel, ot, nt, isDone, userId, onAllRead, onBack,
}: DayReadingProps) {
  const otTracks = useMemo(() => parseReading(ot?.en ?? null, lang), [ot, lang])
  const ntTracks = useMemo(() => parseReading(nt?.en ?? null, lang), [nt, lang])
  const tracks = useMemo(() => [...otTracks, ...ntTracks], [otTracks, ntTracks])

  const [started, setStarted] = useState(false)
  const [selectedChapter, setSelectedChapter] = useState<{ bookId: string; chapter: number; label: string } | null>(null)

  const labels = {
    de: {
      title: `Lesung – Tag ${day}`,
      back: 'Zurück',
      ot: 'Altes Testament',
      nt: 'Neues Testament',
      start: 'Start Reading',
      chapters: 'Kapitel',
      noAudio: 'Keine Kapitel gefunden',
      done: 'Als gelesen markiert',
      read: 'Lesen',
    },
    fr: {
      title: `Lecture – Jour ${day}`,
      back: 'Retour',
      ot: 'Ancien Testament',
      nt: 'Nouveau Testament',
      start: 'Start Reading',
      chapters: 'Chapitres',
      noAudio: 'Aucun chapitre trouvé',
      done: 'Marqué comme lu',
      read: 'Lire',
    },
    en: {
      title: `Reading – Day ${day}`,
      back: 'Back',
      ot: 'Old Testament',
      nt: 'New Testament',
      start: 'Start Reading',
      chapters: 'Chapters',
      noAudio: 'No chapters found',
      done: 'Marked as read',
      read: 'Read',
    },
  }[lang]

  if (tracks.length === 0) {
    return (
      <div className="card">
        <button className="select-input" onClick={onBack} style={{ cursor: 'pointer', marginBottom: 12 }}>
          ← {labels.back}
        </button>
        <div>{labels.noAudio}</div>
      </div>
    )
  }

  return (
    <div className="card" style={{ maxWidth: 720, margin: '0 auto' }}>
      <button className="select-input" onClick={onBack} style={{ cursor: 'pointer', marginBottom: 12 }}>
        ← {labels.back}
      </button>

      <h2 style={{ margin: '0 0 4px 0' }}>{labels.title}</h2>
      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>{dateLabel}</div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
        {otTracks.length > 0 && (
          <div>
            <strong style={{ fontSize: 13, color: 'var(--text-muted)' }}>{labels.ot}</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
              {otTracks.map((t, i) => {
                const active = selectedChapter?.bookId === t.bookId && selectedChapter?.chapter === t.chapter
                return (
                  <span
                    key={`ot-${t.bookId}-${t.chapter}-${i}`}
                    onClick={() => setSelectedChapter({ bookId: t.bookId, chapter: t.chapter, label: t.label })}
                    style={{
                      background: active ? 'var(--primary)' : 'var(--bg)',
                      color: active ? 'white' : 'var(--text)',
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      padding: '4px 8px',
                      fontSize: 13,
                      cursor: 'pointer',
                    }}
                    title={labels.read}
                  >
                    {t.label}
                  </span>
                )
              })}
            </div>
          </div>
        )}

        {ntTracks.length > 0 && (
          <div>
            <strong style={{ fontSize: 13, color: 'var(--text-muted)' }}>{labels.nt}</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
              {ntTracks.map((t, i) => {
                const active = selectedChapter?.bookId === t.bookId && selectedChapter?.chapter === t.chapter
                return (
                  <span
                    key={`nt-${t.bookId}-${t.chapter}-${i}`}
                    onClick={() => setSelectedChapter({ bookId: t.bookId, chapter: t.chapter, label: t.label })}
                    style={{
                      background: active ? 'var(--primary)' : 'var(--bg)',
                      color: active ? 'white' : 'var(--text)',
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      padding: '4px 8px',
                      fontSize: 13,
                      cursor: 'pointer',
                    }}
                    title={labels.read}
                  >
                    {t.label}
                  </span>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {!started ? (
        <button
          onClick={() => setStarted(true)}
          style={{
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            borderRadius: 8,
            padding: '10px 20px',
            fontSize: 15,
            fontWeight: 600,
            cursor: 'pointer',
            marginBottom: 16,
          }}
        >
          ▶ {labels.start}
        </button>
      ) : (
        <div style={{ marginBottom: 16 }}>
          <BibleAudioPlayer
            lang={lang}
            tracks={tracks}
            onAllEnded={() => {
              onAllRead()
            }}
            autoPlay
          />
        </div>
      )}

      {selectedChapter && (
        <ChapterText
          lang={lang}
          bookId={selectedChapter.bookId}
          chapter={selectedChapter.chapter}
          bookLabel={selectedChapter.label}
          userId={userId}
        />
      )}

      {isDone && (
        <div style={{ marginTop: 12, color: 'green', fontSize: 13 }}>✓ {labels.done}</div>
      )}
    </div>
  )
}