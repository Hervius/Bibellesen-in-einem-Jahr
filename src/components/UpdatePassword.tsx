import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

interface UpdatePasswordProps {
  lang: 'de' | 'fr' | 'en'
}

export function UpdatePassword({ lang }: UpdatePasswordProps) {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [status, setStatus] = useState<'idle' | 'saving' | 'done' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getSession()
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (newPassword.length < 6) {
      setError(lang === 'de' ? 'Mindestens 6 Zeichen' : lang === 'fr' ? 'Au moins 6 caractères' : 'At least 6 characters')
      return
    }
    if (newPassword !== confirmPassword) {
      setError(lang === 'de' ? 'Passwörter stimmen nicht überein' : lang === 'fr' ? 'Les mots de passe ne correspondent pas' : 'Passwords do not match')
      return
    }
    setStatus('saving')
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) {
      setError(error.message)
      setStatus('error')
    } else {
      setStatus('done')
    }
  }

  const labels = {
    de: { title: 'Neues Passwort setzen', pw: 'Neues Passwort', confirm: 'Passwort bestätigen', save: 'Speichern', done: 'Passwort gespeichert! Du kannst dich jetzt anmelden.' },
    fr: { title: 'Définir un nouveau mot de passe', pw: 'Nouveau mot de passe', confirm: 'Confirmer le mot de passe', save: 'Enregistrer', done: 'Mot de passe enregistré ! Vous pouvez vous connecter.' },
    en: { title: 'Set new password', pw: 'New password', confirm: 'Confirm password', save: 'Save', done: 'Password saved! You can now sign in.' },
  }[lang]

  if (status === 'done') {
    return (
      <div className="card" style={{ textAlign: 'center' }}>
        <p style={{ color: 'green', fontWeight: 'bold' }}>{labels.done}</p>
        <a href="/" style={{ color: 'var(--primary)' }}>
          {lang === 'de' ? 'Zur Startseite' : lang === 'fr' ? 'Accueil' : 'Home'}
        </a>
      </div>
    )
  }

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>{labels.title}</h3>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 320 }}>
        <input
          type="password"
          className="select-input"
          required
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder={labels.pw}
        />
        <input
          type="password"
          className="select-input"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder={labels.confirm}
        />
        <button
          type="submit"
          disabled={status === 'saving'}
          className="select-input"
          style={{ backgroundColor: 'var(--primary)', color: 'white', border: 'none', fontWeight: 'bold' }}
        >
          {status === 'saving' ? '…' : labels.save}
        </button>
        {error && <p style={{ color: 'red', fontSize: 13, margin: 0 }}>{error}</p>}
      </form>
    </div>
  )
}