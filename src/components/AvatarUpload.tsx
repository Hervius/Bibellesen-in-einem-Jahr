import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

interface AvatarUploadProps {
  userId: string
  currentAvatarUrl?: string | null
  onUploadComplete?: (path: string) => void
  size?: number
}

export function AvatarUpload({
  userId,
  currentAvatarUrl,
  onUploadComplete,
  size = 96,
}: AvatarUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [avatarSrc, setAvatarSrc] = useState<string | null>(null)

  // Avatar-Vorschau laden (privater Bucket → Signed URL erforderlich)
  useEffect(() => {
    if (!currentAvatarUrl) {
      setAvatarSrc(null)
      return
    }
    supabase.storage
      .from('avatars')
      .createSignedUrl(currentAvatarUrl, 3600)
      .then(({ data }) => {
        if (data?.signedUrl) setAvatarSrc(data.signedUrl)
      })
  }, [currentAvatarUrl])

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    // Dateityp prüfen
    if (!file.type.startsWith('image/')) {
      alert('Bitte wähle eine Bilddatei aus.')
      return
    }

    setUploading(true)

    const fileExt = file.name.split('.').pop()
    // Pfad muss mit userId beginnen (RLS erfordert dies)
    const filePath = `${userId}/avatar.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true })

    if (uploadError) {
      alert('Upload fehlgeschlagen: ' + uploadError.message)
      setUploading(false)
      return
    }

    // Avatar-Pfad in profiles speichern
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: filePath, updated_at: new Date().toISOString() })
      .eq('id', userId)

    if (updateError) {
      alert('Profil-Update fehlgeschlagen: ' + updateError.message)
      setUploading(false)
      return
    }

    // Vorschau aktualisieren
    const { data: signed } = await supabase.storage
      .from('avatars')
      .createSignedUrl(filePath, 3600)
    if (signed?.signedUrl) setAvatarSrc(signed.signedUrl)

    onUploadComplete?.(filePath)
    setUploading(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      {avatarSrc ? (
        <img
          src={avatarSrc}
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
            color: '#888',
            fontSize: 12,
          }}
        >
          Kein Avatar
        </div>
      )}

      <label
        style={{
          padding: '6px 16px',
          background: uploading ? '#ccc' : '#4caf50',
          color: '#fff',
          borderRadius: 6,
          cursor: uploading ? 'not-allowed' : 'pointer',
          fontSize: 14,
        }}
      >
        {uploading ? 'Wird hochgeladen...' : 'Avatar hochladen'}
        <input
          type="file"
          accept="image/*"
          onChange={handleUpload}
          disabled={uploading}
          style={{ display: 'none' }}
        />
      </label>
    </div>
  )
}