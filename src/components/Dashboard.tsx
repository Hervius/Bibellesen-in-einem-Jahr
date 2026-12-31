import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

interface DashboardUser {
  userId: string
  nickname: string | null
  avatarUrl: string | null
  completedDays: number
}

interface DashboardProps {
  year?: number
  totalDays?: number
  currentUserId?: string | null
}

export function Dashboard({ year = 2026, totalDays = 365, currentUserId }: DashboardProps) {
  const [users, setUsers] = useState<DashboardUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchDashboard() {
      setLoading(true)
      setError(null)

      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, avatar_url, nickname')
        .eq('progress_visibility', 'public')

      if (profileError) {
        setError(profileError.message)
        setLoading(false)
        return
      }

      if (!profiles || profiles.length === 0) {
        setUsers([])
        setLoading(false)
        return
      }

      const results: DashboardUser[] = []
      for (const profile of profiles) {
        const { count, error: countError } = await supabase
          .from('reading_progress')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', profile.id)
          .eq('year', year)

        if (!countError) {
          results.push({
            userId: profile.id,
            nickname: profile.nickname ?? null,
            avatarUrl: profile.avatar_url,
            completedDays: count ?? 0,
          })
        }
      }

      results.sort((a, b) => b.completedDays - a.completedDays)
      setUsers(results)
      setLoading(false)
    }

    fetchDashboard()
  }, [year])

  if (loading) return <div style={{ padding: 12, color: 'var(--text-muted)' }}>Lade …</div>
  if (error) return <div style={{ padding: 12, color: 'var(--accent-red, #c00)' }}>Fehler: {error}</div>
  if (users.length === 0) return <div style={{ padding: 12, color: 'var(--text-muted)' }}>Noch keine öffentlichen Fortschritte.</div>

  const total = users.length
  const myIndex = currentUserId ? users.findIndex(u => u.userId === currentUserId) : -1
  const myRank = myIndex >= 0 ? myIndex + 1 : null

  let visible: { user: DashboardUser; rank: number }[] = []
  if (total <= 10) {
    visible = users.map((u, i) => ({ user: u, rank: i + 1 }))
  } else {
    const top3 = users.slice(0, 3).map((u, i) => ({ user: u, rank: i + 1 }))
    visible = [...top3]

    if (myRank !== null && myRank > 3) {
      const prevRank = myRank - 1
      if (prevRank > 3) {
        visible.push({ user: users[prevRank - 1], rank: prevRank })
      }
      visible.push({ user: users[myRank - 1], rank: myRank })
    } else if (myRank === null) {
      if (total >= 4) visible.push({ user: users[3], rank: 4 })
    }
  }

  const showEllipsisAfterTop3 = total > 10 && visible[3] && visible[3].rank > 4

  return (
    <div style={{ padding: 8 }}>
      <h4 style={{ margin: '0 0 10px 0', fontSize: 14, color: 'var(--text-muted)', fontWeight: 600 }}>
        Fortschritt – {year}
      </h4>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {visible.map((entry, idx) => (
          <React.Fragment key={`${entry.user.userId}-${entry.rank}`}>
            {showEllipsisAfterTop3 && idx === 3 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>…</div>
            )}
            <DashboardRow
              user={entry.user}
              totalDays={totalDays}
              rank={entry.rank}
              highlight={entry.user.userId === currentUserId}
            />
          </React.Fragment>
        ))}
      </div>
    </div>
  )
}

function DashboardRow({
  user,
  totalDays,
  rank,
  highlight,
}: {
  user: DashboardUser
  totalDays: number
  rank: number
  highlight: boolean
}) {
  const [avatarSrc, setAvatarSrc] = useState<string | null>(null)
  const pct = Math.min(100, (user.completedDays / totalDays) * 100)

  useEffect(() => {
    if (!user.avatarUrl) return
    supabase.storage
      .from('avatars')
      .createSignedUrl(user.avatarUrl, 3600)
      .then(({ data }) => { if (data?.signedUrl) setAvatarSrc(data.signedUrl) })
  }, [user.avatarUrl])

  // Goldene Medaillen für Top 3
  const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : null
  const displayName = user.nickname || `${user.userId.slice(0, 6)}…`

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '8px 10px',
        background: highlight
          ? 'rgba(184, 134, 11, 0.12)'
          : rank <= 3
            ? 'rgba(184, 134, 11, 0.06)'
            : 'transparent',
        borderRadius: 10,
        border: highlight
          ? '1px solid var(--primary)'
          : rank === 1
            ? '1px solid rgba(184, 134, 11, 0.35)'
            : '1px solid var(--border)',
        fontSize: 13,
        color: 'var(--text)',
      }}
    >
      {/* Platz / Medaille */}
      <div style={{ width: 28, textAlign: 'center', fontWeight: 700, fontSize: medal ? 18 : 14 }}>
        {medal ?? <span style={{ color: 'var(--text-muted)' }}>{rank}</span>}
      </div>

      {/* Avatar */}
      {avatarSrc ? (
        <img
          src={avatarSrc}
          alt=""
          style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' }}
        />
      ) : (
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: 'var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 11,
            color: 'var(--text-muted)',
          }}
        >
          ?
        </div>
      )}

      {/* Name + Fortschritt */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
          <span
            style={{
              fontWeight: highlight ? 700 : 500,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              color: 'var(--text)',
            }}
          >
            {displayName}
          </span>
          <span style={{ fontWeight: 600, color: 'var(--text)' }}>
            {user.completedDays}/{totalDays}
          </span>
        </div>
        <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
          <div
            style={{
              width: `${pct}%`,
              height: '100%',
              background: 'var(--primary)',
              borderRadius: 2,
              transition: 'width 0.3s ease',
            }}
          />
        </div>
      </div>
    </div>
  )
}