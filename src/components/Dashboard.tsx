import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

interface DashboardUser {
  userId: string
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

      // 1. Alle öffentlichen Profile abrufen
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, avatar_url')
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

      // 2. Für jedes Profil die Anzahl der Lesetage zählen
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
            avatarUrl: profile.avatar_url,
            completedDays: count ?? 0,
          })
        }
      }

      // Nach Fortschritt absteigend sortieren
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
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {users.map((user) => (
          <DashboardRow
            key={user.userId}
            user={user}
            totalDays={totalDays}
          />
        ))}
      </div>
    </div>
  )
}

function DashboardRow({
  user,
  totalDays,
}: {
  user: DashboardUser
  totalDays: number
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

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: 12,
        background: '#f9f9f9',
        borderRadius: 8,
      }}
    >
      {/* Avatar */}
      {avatarSrc ? (
        <img
          src={avatarSrc}
          alt="Avatar"
          style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }}
        />
      ) : (
        <div
          style={{
            width: 48,
            height: 48,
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

      {/* Fortschrittsbalken */}
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
          <span style={{ fontSize: 14 }}>
            {user.userId.slice(0, 8)}…
          </span>
          <span style={{ fontSize: 14, fontWeight: 600 }}>
            {user.completedDays} / {totalDays} Tage
          </span>
        </div>
        <div
          style={{
            height: 8,
            background: '#e0e0e0',
            borderRadius: 4,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${pct}%`,
              height: '100%',
              background: pct >= 100 ? '#4caf50' : '#2196f3',
              borderRadius: 4,
              transition: 'width 0.3s ease',
            }}
          />
        </div>
      </div>
    </div>
  )
}