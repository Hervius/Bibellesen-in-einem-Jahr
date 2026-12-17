import { useEffect, useState } from 'react'
import { ApiClient, BibleClient } from '@youversion/platform-core'

const apiClient = new ApiClient({ appKey: import.meta.env.VITE_YOUVERSION_APP_KEY })
const bibleClient = new BibleClient(apiClient)

// Bestätigte Version-IDs aus getVersions:
const VERSION_IDS: Record<'de' | 'fr' | 'en', number> = {
  de: 73,    // Hoffnung für Alle (HFA)
  fr: 93,    // Bible Segond 1910 (LSG)
  en: 111,   // New International Version 2011 (NIV)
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
        const today = new Date()
        const start = new Date(year, 0, 0)
        const dayOfYear = Math.floor(
          (today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
        )

        // YouVersion zählt 1. Januar = Tag 1 → dayOfYear - 1
        const votd: any = await bibleClient.getVOTD(dayOfYear - 1)
        const passageId: string | undefined = votd?.passage_id

        if (!passageId) {
          if (!cancelled) setLoading(false)
          return
        }

        const versionId = VERSION_IDS[lang]
        const passage: any = await bibleClient.getPassage(versionId, passageId, 'text')

        const text: string =
          typeof passage?.content === 'string'
            ? passage.content
            : Array.isArray(passage?.content)
              ? passage.content
                  .map((p: any) => (typeof p === 'string' ? p : p?.text || ''))
                  .join('')
              : ''

        const ref = passageId.replace(/\./g, ' ').replace(/ (\d+)$/, ':$1')

        if (!cancelled && text) {
          setVerse({ text, ref })
        }
      } catch (e) {
        console.error('WordOfDay error:', e)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [year, lang])

  if (loading) {
    return <div style={{ padding: 12, fontSize: 13 }}>Lade Wort des Tages …</div>
  }
  if (!verse) {
    return (
      <div style={{ padding: 12, fontSize: 13, color: 'var(--text-muted)' }}>
        Kein Vers verfügbar.
      </div>
    )
  }

  return (
    <div style={{ padding: 8 }}>
      <h4 style={{ margin: '0 0 8px 0', fontSize: 14 }}>
        {lang === 'de'
          ? 'Wort des Tages'
          : lang === 'fr'
            ? 'Parole du jour'
            : 'Word of the Day'}
      </h4>
      <p style={{ fontStyle: 'italic', margin: 0, fontSize: 14, lineHeight: 1.5 }}>
        „{verse.text}"
      </p>
      <p style={{ margin: '6px 0 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
        — {verse.ref}
      </p>
    </div>
  )
}