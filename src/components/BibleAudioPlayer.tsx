import { useEffect, useState, useRef } from 'react'
import AudioPlayer from 'react-h5-audio-player'
import 'react-h5-audio-player/lib/styles.css'
import { ApiClient, AudioBiblesClient } from '@youversion/platform-core'

const apiClient = new ApiClient({ appKey: import.meta.env.VITE_YOUVERSION_APP_KEY })
const audioClient = new AudioBiblesClient(apiClient)

const TARGET_STABLE_IDS: Record<'de' | 'fr' | 'en', string> = {
  de: 'leaonRj0mQKABHcGGGnA1w',      // Hoffnung für Alle
  fr: 'VhCRfPNdqZgYKcwqYZ-Otg',      // La Bible du Semeur
  en: 'YJ2Leg1RYmqSrjhD9-i4lQ'       // NIV (Anglicised), Audio Edition
}

export const BOOKS: { id: string; name: { de: string; fr: string; en: string } }[] = [
  { id: 'GEN', name: { de: '1. Mose', fr: 'Genèse', en: 'Genesis' } },
  { id: 'EXO', name: { de: '2. Mose', fr: 'Exode', en: 'Exodus' } },
  { id: 'LEV', name: { de: '3. Mose', fr: 'Lévitique', en: 'Leviticus' } },
  { id: 'NUM', name: { de: '4. Mose', fr: 'Nombres', en: 'Numbers' } },
  { id: 'DEU', name: { de: '5. Mose', fr: 'Deutéronome', en: 'Deuteronomy' } },
  { id: 'JOS', name: { de: 'Josua', fr: 'Josué', en: 'Joshua' } },
  { id: 'JDG', name: { de: 'Richter', fr: 'Juges', en: 'Judges' } },
  { id: 'RUT', name: { de: 'Rut', fr: 'Ruth', en: 'Ruth' } },
  { id: '1SA', name: { de: '1. Samuel', fr: '1 Samuel', en: '1 Samuel' } },
  { id: '2SA', name: { de: '2. Samuel', fr: '2 Samuel', en: '2 Samuel' } },
  { id: '1KI', name: { de: '1. Könige', fr: '1 Rois', en: '1 Kings' } },
  { id: '2KI', name: { de: '2. Könige', fr: '2 Rois', en: '2 Kings' } },
  { id: '1CH', name: { de: '1. Chronik', fr: '1 Chroniques', en: '1 Chronicles' } },
  { id: '2CH', name: { de: '2. Chronik', fr: '2 Chroniques', en: '2 Chronicles' } },
  { id: 'EZR', name: { de: 'Esra', fr: 'Esdras', en: 'Ezra' } },
  { id: 'NEH', name: { de: 'Nehemia', fr: 'Néhémie', en: 'Nehemiah' } },
  { id: 'EST', name: { de: 'Ester', fr: 'Esther', en: 'Esther' } },
  { id: 'JOB', name: { de: 'Hiob', fr: 'Job', en: 'Job' } },
  { id: 'PSA', name: { de: 'Psalm', fr: 'Psaumes', en: 'Psalm' } },
  { id: 'PRO', name: { de: 'Sprüche', fr: 'Proverbes', en: 'Proverbs' } },
  { id: 'ECC', name: { de: 'Prediger', fr: 'Ecclésiaste', en: 'Ecclesiastes' } },
  { id: 'SNG', name: { de: 'Hoheslied', fr: 'Cantique des Cantiques', en: 'Song of Songs' } },
  { id: 'ISA', name: { de: 'Jesaja', fr: 'Ésaïe', en: 'Isaiah' } },
  { id: 'JER', name: { de: 'Jeremia', fr: 'Jérémie', en: 'Jeremiah' } },
  { id: 'LAM', name: { de: 'Klagelieder', fr: 'Lamentations', en: 'Lamentations' } },
  { id: 'EZK', name: { de: 'Ezechiel', fr: 'Ézéchiel', en: 'Ezekiel' } },
  { id: 'DAN', name: { de: 'Daniel', fr: 'Daniel', en: 'Daniel' } },
  { id: 'HOS', name: { de: 'Hosea', fr: 'Osée', en: 'Hosea' } },
  { id: 'JOL', name: { de: 'Joel', fr: 'Joël', en: 'Joel' } },
  { id: 'AMO', name: { de: 'Amos', fr: 'Amos', en: 'Amos' } },
  { id: 'OBA', name: { de: 'Obadja', fr: 'Abdias', en: 'Obadiah' } },
  { id: 'JON', name: { de: 'Jona', fr: 'Jonas', en: 'Jonah' } },
  { id: 'MIC', name: { de: 'Micha', fr: 'Michée', en: 'Micah' } },
  { id: 'NAM', name: { de: 'Nahum', fr: 'Nahum', en: 'Nahum' } },
  { id: 'HAB', name: { de: 'Habakuk', fr: 'Habaquq', en: 'Habakkuk' } },
  { id: 'ZEP', name: { de: 'Zefanja', fr: 'Sophonie', en: 'Zephaniah' } },
  { id: 'HAG', name: { de: 'Haggai', fr: 'Aggée', en: 'Haggai' } },
  { id: 'ZEC', name: { de: 'Sacharja', fr: 'Zacharie', en: 'Zechariah' } },
  { id: 'MAL', name: { de: 'Maleachi', fr: 'Malachie', en: 'Malachi' } },
  { id: 'MAT', name: { de: 'Matthäus', fr: 'Matthieu', en: 'Matthew' } },
  { id: 'MRK', name: { de: 'Markus', fr: 'Marc', en: 'Mark' } },
  { id: 'LUK', name: { de: 'Lukas', fr: 'Luc', en: 'Luke' } },
  { id: 'JHN', name: { de: 'Johannes', fr: 'Jean', en: 'John' } },
  { id: 'ACT', name: { de: 'Apostelgeschichte', fr: 'Actes', en: 'Acts' } },
  { id: 'ROM', name: { de: 'Römer', fr: 'Romains', en: 'Romans' } },
  { id: '1CO', name: { de: '1. Korinther', fr: '1 Corinthiens', en: '1 Corinthians' } },
  { id: '2CO', name: { de: '2. Korinther', fr: '2 Corinthiens', en: '2 Corinthians' } },
  { id: 'GAL', name: { de: 'Galater', fr: 'Galates', en: 'Galatians' } },
  { id: 'EPH', name: { de: 'Epheser', fr: 'Éphésiens', en: 'Ephesians' } },
  { id: 'PHP', name: { de: 'Philipper', fr: 'Philippiens', en: 'Philippians' } },
  { id: 'COL', name: { de: 'Kolosser', fr: 'Colossiens', en: 'Colossians' } },
  { id: '1TH', name: { de: '1. Thessalonicher', fr: '1 Thessaloniciens', en: '1 Thessalonians' } },
  { id: '2TH', name: { de: '2. Thessalonicher', fr: '2 Thessaloniciens', en: '2 Thessalonians' } },
  { id: '1TI', name: { de: '1. Timotheus', fr: '1 Timothée', en: '1 Timothy' } },
  { id: '2TI', name: { de: '2. Timotheus', fr: '2 Timothée', en: '2 Timothy' } },
  { id: 'TIT', name: { de: 'Titus', fr: 'Tite', en: 'Titus' } },
  { id: 'PHM', name: { de: 'Philemon', fr: 'Philémon', en: 'Philemon' } },
  { id: 'HEB', name: { de: 'Hebräer', fr: 'Hébreux', en: 'Hebrews' } },
  { id: 'JAS', name: { de: 'Jakobus', fr: 'Jacques', en: 'James' } },
  { id: '1PE', name: { de: '1. Petrus', fr: '1 Pierre', en: '1 Peter' } },
  { id: '2PE', name: { de: '2. Petrus', fr: '2 Pierre', en: '2 Peter' } },
  { id: '1JN', name: { de: '1. Johannes', fr: '1 Jean', en: '1 John' } },
  { id: '2JN', name: { de: '2. Johannes', fr: '2 Jean', en: '2 John' } },
  { id: '3JN', name: { de: '3. Johannes', fr: '3 Jean', en: '3 John' } },
  { id: 'JUD', name: { de: 'Judas', fr: 'Jude', en: 'Jude' } },
  { id: 'REV', name: { de: 'Offenbarung', fr: 'Apocalypse', en: 'Revelation' } }
]

export interface AudioTrack {
  bookId: string
  chapter: number
  label: string
}

interface Props {
  lang: 'de' | 'fr' | 'en'
  /** Einzelmodus */
  bookId?: string
  chapter?: number
  /** Playlist-Modus */
  tracks?: AudioTrack[]
  /** Callback nach jedem Kapitel (Index) */
  onTrackEnded?: (index: number) => void
  /** Callback nach Ende aller Kapitel */
  onAllEnded?: () => void
  autoPlay?: boolean
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2]

export function BibleAudioPlayer({
  lang,
  bookId,
  chapter,
  tracks,
  onTrackEnded,
  onAllEnded,
  autoPlay = false,
}: Props) {
  const isPlaylist = !!tracks && tracks.length > 0

  const [currentIndex, setCurrentIndex] = useState(0)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [rate, setRate] = useState(1)
  const audioRef = useRef<AudioPlayer>(null)

  // Aktuelles Kapitel bestimmen
  const active = isPlaylist
    ? tracks![currentIndex]
    : { bookId: bookId || '', chapter: chapter || 1, label: '' }

  useEffect(() => {
    if (isPlaylist) setCurrentIndex(0)
  }, [tracks])

  useEffect(() => {
    let cancelled = false

    async function load() {
      if (!active.bookId || !active.chapter) return
      setAudioUrl(null)
      setError(null)
      setLoading(true)

      try {
        const page = await audioClient.getAudioBibles({
          language_ranges: [lang],
          page_size: 20,
        })

        const targetId = TARGET_STABLE_IDS[lang]
        const recording = page?.data?.find((r: any) => r.stable_id === targetId)

        if (!recording) {
          if (!cancelled) setError(`Gewünschte Version (${lang.toUpperCase()}) nicht verfügbar`)
          return
        }

        const chapterData = await audioClient.getChapter(
          recording.id,
          active.bookId,
          String(active.chapter)
        )

        if (!chapterData) {
          if (!cancelled) {
            setError('Dieses Kapitel hat kein Audio')
            // Playlist: nächstes Kapitel überspringen
            if (isPlaylist && currentIndex + 1 < tracks!.length) {
              setCurrentIndex(i => i + 1)
            } else if (isPlaylist) {
              onAllEnded?.()
            }
          }
          return
        }

        const sources = chapterData.playback_sources || []
        const mp3 = sources.find((s: any) => s.format === 'mp3')
        if (mp3) {
          if (!cancelled) setAudioUrl(mp3.url)
        } else {
          if (!cancelled) {
            setError('Keine MP3-Quelle verfügbar')
            if (isPlaylist && currentIndex + 1 < tracks!.length) {
              setCurrentIndex(i => i + 1)
            } else if (isPlaylist) {
              onAllEnded?.()
            }
          }
        }
      } catch (e: any) {
        if (!cancelled) setError(`Audio konnte nicht geladen werden: ${e?.message ?? e}`)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [lang, active.bookId, active.chapter, currentIndex, isPlaylist])

  useEffect(() => {
    const audio = audioRef.current?.audio.current
    if (audio) audio.playbackRate = rate
  }, [audioUrl, rate])

  const handleSpeed = (r: number) => {
    setRate(r)
    const audio = audioRef.current?.audio.current
    if (audio) audio.playbackRate = r
  }

  const handleEnded = () => {
    if (isPlaylist) {
      onTrackEnded?.(currentIndex)
      if (currentIndex + 1 < tracks!.length) {
        setCurrentIndex(i => i + 1)
      } else {
        onAllEnded?.()
      }
    }
  }

  return (
    <div>
      {isPlaylist && (
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
          {lang === 'de' ? 'Kapitel' : lang === 'fr' ? 'Chapitre' : 'Chapter'}{' '}
          {currentIndex + 1} / {tracks!.length} – {active.label}
        </div>
      )}

      <div style={{ display: 'flex', gap: 4, marginBottom: 6, flexWrap: 'wrap' }}>
        {SPEEDS.map(r => (
          <button
            key={r}
            onClick={() => handleSpeed(r)}
            style={{
              fontSize: 11,
              padding: '2px 8px',
              cursor: 'pointer',
              borderRadius: 4,
              border: '1px solid #ddd',
              background: rate === r ? 'var(--primary)' : '#f5f5f5',
              color: rate === r ? 'white' : 'inherit',
            }}
          >
            {r}×
          </button>
        ))}
      </div>

      {loading && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Lade Audio …</div>}
      {error && <div style={{ fontSize: 12, color: '#c00' }}>{error}</div>}
      {audioUrl && (
        <AudioPlayer
          ref={audioRef}
          src={audioUrl}
          autoPlayAfterSrcChange={autoPlay || isPlaylist}
          onEnded={handleEnded}
          showJumpControls={false}
          style={{ width: '100%' }}
        />
      )}
    </div>
  )
}