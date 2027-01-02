import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

interface TopVerse {
  verse_ref: string
  verse_text: string | null
  like_count: number
}

export function TopVerses({ year }: { year: number }) {
  const [verses, setVerses] = useState<TopVerse[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('verse_likes_summary')
      .select('*')
      .eq('year', year)
      .order('like_count', { ascending: false })
      .limit(10)
      .then(({ data }) => {
        setVerses((data as TopVerse[]) ?? [])
        setLoading(false)
      })
  }, [year])

  if (loading) return <div style={{ padding: 12 }}>Lade …</div>
  if (verses.length === 0) return <div style={{ padding: 12, color: 'var(--text-muted)' }}>Noch keine Likes.</div>

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>
        Top-Verse {year}
      </h3>
      <ol style={{ paddingLeft: 20, margin: 0 }}>
        {verses.map(v => (
          <li key={v.verse_ref} style={{ marginBottom: 10 }}>
            <div style={{ fontWeight: 600 }}>{v.verse_ref}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {v.like_count} {v.like_count === 1 ? 'Like' : 'Likes'}
            </div>
            {v.verse_text && (
              <div
                style={{
                  fontSize: 13,
                  color: 'var(--text-muted)',
                  fontStyle: 'italic',
                  fontFamily: 'Lora, Georgia, serif',
                }}
              >
                „{v.verse_text}"
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}