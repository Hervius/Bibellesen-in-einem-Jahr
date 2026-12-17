import { useEffect, useState } from 'react'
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
}

export function Dashboard({ year = 2026, totalDays = 365 }: DashboardProps) {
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

  if (loading) return <div style={{ padding: 24 }}>Dashboard wird geladen...</div>
  if (error) return <div style={{ padding: 24, color: 'red' }}>Fehler: {error}</div>
  if (users.length === 0) {
    return <div style={{ padding: 24 }}>Noch keine öffentlichen Fortschrittsdaten.</div>
  }

  return (
    <div style={{ padding: 24, maxWidth: 800, margin: '0 auto' }}>
      <h2 style={{ marginBottom: 16 }}>Fortschritt – {year}</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {users.map((user, index) => (
          <DashboardRow
            key={user.userId}
            user={user}
            totalDays={totalDays}
            rank={index + 1}
          />
        ))}
      </div>
    </div>
  )
}

function DashboardRow({
  user,
  totalDays,
  rank,
}: {
  user: DashboardUser
  totalDays: number
  rank: number
}) {
  const [avatarSrc, setAvatarSrc] = useState<string | null>(null)
  const pct = Math.min(100, (user.completedDays / totalDays) * 100)

  useEffect(() => {
    if (!user.avatarUrl) return
    supabase.storage
      .from('avatars')
      .createSignedUrl(user.avatarUrl, 3600)
      .then(({ data }) => {
        if (data?.signedUrl) setAvatarSrc(data.signedUrl)
      })
  }, [user.avatarUrl])

  const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `${rank}.`
  const displayName = user.nickname || `${user.userId.slice(0, 8)}…`

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        background: rank <= 3 ? '#fffbea' : '#f9f9f9',
        borderRadius: 8,
        border: rank === 1 ? '2px solid #f5c518' : 'none',
      }}
    >
      <div style={{ width: 36, textAlign: 'center', fontSize: 18, fontWeight: 700 }}>
        {medal}
      </div>

      {avatarSrc ? (
        <img
          src={avatarSrc}
          alt="Avatar"
          style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }}
        />
      ) : (
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            background: '#ddd',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 12,
            color: '#888',
          }}
        >
          ?
        </div>
      )}

      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
          <span style={{ fontSize: 14, fontWeight: rank <= 3 ? 600 : 400 }}>
            {displayName}
          </span>
          <span style={{ fontSize: 14, fontWeight: 600 }}>
            {user.completedDays} / {totalDays} Tage
          </span>
        </div>
        <div style={{ height: 8, background: '#e0e0e0', borderRadius: 4, overflow: 'hidden' }}>
          <div
            style={{
              width: `${pct}%`,
              height: '100%',
              background: rank === 1 ? '#f5c518' : '#2196f3',
              borderRadius: 4,
              transition: 'width 0.3s ease',
            }}
          />
        </div>
      </div>
    </div>
  )
}