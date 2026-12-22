import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { AvatarUpload } from './AvatarUpload'
import { ChangePassword } from './ChangePassword'

interface ProfileEditorProps {
  userId: string
  lang: 'de' | 'fr' | 'en'
  onProfileUpdated?: () => void
}

export function ProfileEditor({ userId, lang, onProfileUpdated }: ProfileEditorProps) {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [nickname, setNickname] = useState('')
  const [visibility, setVisibility] = useState<'public' | 'private'>('private')
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)

  async function loadProfile() {
    const { data, error } = await supabase
      .from('profiles')
      .select('avatar_url, nickname, progress_visibility')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      console.error('load profile error:', error)
      return
    }
    setAvatarUrl(data?.avatar_url ?? null)
    setNickname(data?.nickname ?? '')
    setVisibility((data?.progress_visibility as 'public' | 'private') ?? 'private')
  }

  useEffect(() => {
    loadProfile()
  }, [userId])

  async function save() {
    setSaving(true)
    const { error } = await supabase.rpc('update_my_profile', {
      new_avatar_url: avatarUrl,
      new_nickname: nickname,
      new_visibility: visibility,
    })
    setSaving(false)

    if (error) {
      console.error('save profile error:', error)
      alert('Speichern fehlgeschlagen: ' + error.message)
      return
    }
    setEditing(false)
    await loadProfile()
    onProfileUpdated?.()
  }

  const labels = {
    de: {
      title: 'Profil & Avatar',
      edit: 'Bearbeiten',
      save: 'Speichern',
      cancel: 'Abbrechen',
      nick: 'Dein Spitzname',
      public: 'Fortschritt öffentlich im Community-Dashboard zeigen',
      none: '—',
    },
    fr: {
      title: 'Profil & Avatar',
      edit: 'Modifier',
      save: 'Enregistrer',
      cancel: 'Annuler',
      nick: 'Ton pseudo',
      public: 'Afficher ma progression publiquement',
      none: '—',
    },
    en: {
      title: 'Profile & Avatar',
      edit: 'Edit',
      save: 'Save',
      cancel: 'Cancel',
      nick: 'Your nickname',
      public: 'Show my progress publicly in the community dashboard',
      none: '—',
    },
  }[lang]

  if (!editing) {
    return (
      <div className="card profile-card">
        <AvatarDisplay path={avatarUrl} size={96} />
        <div style={{ flex: 1 }}>
          <strong>{labels.title}</strong>
          <div style={{ fontSize: 18, marginTop: 4 }}>{nickname || labels.none}</div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            {visibility === 'public' ? '🌍 public' : '🔒 private'}
          </div>
        </div>
        <button
          className="select-input"
          style={{ cursor: 'pointer' }}
          onClick={() => setEditing(true)}
        >
          {labels.edit}
        </button>
      </div>
    )
  }

  return (
    <div className="card profile-card">
      <AvatarUpload
        userId={userId}
        currentAvatarUrl={avatarUrl}
        onUploadComplete={(path) => setAvatarUrl(path)}
      />
      <div style={{ flex: 1 }}>
        <strong>{labels.title}</strong>
        <div style={{ display: 'flex', gap: 8, marginTop: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="select-input"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder={labels.nick}
            maxLength={30}
            style={{ width: 200 }}
          />
          <button
            onClick={save}
            disabled={saving}
            className="select-input"
            style={{ cursor: 'pointer' }}
          >
            {saving ? '…' : labels.save}
          </button>
          <button
            onClick={() => { setEditing(false); loadProfile() }}
            className="select-input"
            style={{ cursor: 'pointer' }}
          >
            {labels.cancel}
          </button>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, cursor: 'pointer', fontSize: 14 }}>
          <input
            type="checkbox"
            checked={visibility === 'public'}
            onChange={(e) => setVisibility(e.target.checked ? 'public' : 'private')}
          />
          {labels.public}
        </label>

        {/* Passwort ändern */}
        <div style={{ marginTop: 10 }}>
          <ChangePassword lang={lang} />
        </div>
      </div>
    </div>
  )
}

function AvatarDisplay({ path, size }: { path: string | null; size: number }) {
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    if (!path) { setSrc(null); return }
    supabase.storage
      .from('avatars')
      .createSignedUrl(path, 3600)
      .then(({ data }) => { if (data?.signedUrl) setSrc(data.signedUrl) })
  }, [path])

  return src ? (
    <img
      src={src}
      alt="Avatar"
      style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover' }}
    />
  ) : (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: '#e0e0e0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 12,
        color: '#888',
      }}
    >
      Kein Avatar
    </div>
  )
}