import { useState } from 'react'
import { supabase } from '../lib/supabase'

interface ChangePasswordProps {
  lang: 'de' | 'fr' | 'en'
}

export function ChangePassword({ lang }: ChangePasswordProps) {
  const [open, setOpen] = useState(false)
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [status, setStatus] = useState<'idle' | 'saving' | 'done' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  const labels = {
    de: {
      btn: 'Passwort ändern',
      title: 'Neues Passwort',
      save: 'Speichern',
      cancel: 'Abbrechen',
      done: 'Passwort geändert!',
      mismatch: 'Passwörter stimmen nicht überein',
      tooShort: 'Mindestens 6 Zeichen',
      placeholder: '••••••',
    },
    fr: {
      btn: 'Changer le mot de passe',
      title: 'Nouveau mot de passe',
      save: 'Enregistrer',
      cancel: 'Annuler',
      done: 'Mot de passe modifié !',
      mismatch: 'Les mots de passe ne correspondent pas',
      tooShort: 'Au moins 6 caractères',
      placeholder: '••••••',
    },
    en: {
      btn: 'Change password',
      title: 'New password',
      save: 'Save',
      cancel: 'Cancel',
      done: 'Password changed!',
      mismatch: 'Passwords do not match',
      tooShort: 'At least 6 characters',
      placeholder: '••••••',
    },
  }[lang]

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (pw.length < 6) {
      setError(labels.tooShort)
      return
    }
    if (pw !== pw2) {
      setError(labels.mismatch)
      return
    }
    setStatus('saving')
    const { error } = await supabase.auth.updateUser({ password: pw })
    if (error) {
      setError(error.message)
      setStatus('error')
    } else {
      setStatus('done')
      setPw('')
      setPw2('')
    }
  }

  if (!open) {
    return (
      <button
        className="select-input"
        style={{ cursor: 'pointer' }}
        onClick={() => { setOpen(true); setStatus('idle'); setError(null) }}
      >
        {labels.btn}
      </button>
    )
  }

  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 280 }}>
      <strong style={{ fontSize: 13 }}>{labels.title}</strong>
      <input
        type="password"
        className="select-input"
        required
        value={pw}
        onChange={(e) => setPw(e.target.value)}
        placeholder={labels.placeholder}
      />
      <input
        type="password"
        className="select-input"
        required
        value={pw2}
        onChange={(e) => setPw2(e.target.value)}
        placeholder={labels.placeholder}
      />
      <div style={{ display: 'flex', gap: 6 }}>
        <button
          type="submit"
          className="select-input"
          disabled={status === 'saving'}
          style={{ cursor: 'pointer' }}
        >
          {status === 'saving' ? '…' : labels.save}
        </button>
        <button
          type="button"
          className="select-input"
          onClick={() => { setOpen(false); setError(null); setStatus('idle') }}
          style={{ cursor: 'pointer' }}
        >
          {labels.cancel}
        </button>
      </div>
      {status === 'done' && (
        <div style={{ color: 'green', fontSize: 12 }}>✓ {labels.done}</div>
      )}
      {error && <div style={{ color: 'red', fontSize: 12 }}>{error}</div>}
    </form>
  )
}