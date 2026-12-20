import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

interface DayNoteProps {
  userId: string
  year: number
  day: number
  lang: 'de' | 'fr' | 'en'
  hasNote?: boolean
  onSaved?: () => void
}

// Daynote
export function DayNote({ userId, year, day, lang, hasNote, onSaved }: DayNoteProps) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(hasNote ?? false)

  const labels = {
    de: { btn: 'Notiz', placeholder: 'Deine Gedanken zu diesem Tag …', save: 'Speichern', close: 'Schließen', saved: 'Gespeichert', empty: 'Noch keine Notiz.' },
    fr: { btn: 'Note', placeholder: 'Tes pensées sur ce jour …', save: 'Enregistrer', close: 'Fermer', saved: 'Enregistré', empty: 'Aucune note.' },
    en: { btn: 'Note', placeholder: 'Your thoughts on this day …', save: 'Save', close: 'Close', saved: 'Saved', empty: 'No note yet.' },
  }[lang]

  useEffect(() => {
    if (!open) return
    setLoading(true)
    supabase
      .from('reading_notes')
      .select('note')
      .eq('user_id', userId)
      .eq('year', year)
      .eq('day', day)
      .maybeSingle()
      .then(({ data }) => {
        setNote(data?.note ?? '')
        setSaved(!!data?.note)
        setLoading(false)
      })
  }, [open, userId, year, day])

  async function saveNote() {
    setSaving(true)
    const { error } = await supabase
      .from('reading_notes')
      .upsert({
        user_id: userId,
        year,
        day,
        note: note.trim(),
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id,year,day' })
    setSaving(false)
    if (error) {
      alert('Speichern fehlgeschlagen: ' + error.message)
      return
    }
    setSaved(!!note.trim())
    onSaved?.()
  }

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(o => !o)}
        title={labels.btn}
        style={{
          cursor: 'pointer',
          border: '1px solid var(--border)',
          background: saved ? '#fef9c3' : '#fff',
          borderRadius: 6,
          padding: '2px 6px',
          fontSize: 12,
        }}
      >
        {saved ? '📝' : '✏️'}
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: '110%',
            zIndex: 50,
            background: '#fff',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: 10,
            width: 280,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          }}
        >
          {loading ? (
            <div style={{ fontSize: 12 }}>Lade …</div>
          ) : (
            <>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={labels.placeholder}
                rows={6}
                style={{
                  width: '100%',
                  fontSize: 13,
                  padding: 6,
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  resize: 'vertical',
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 6 }}>
                <button
                  onClick={() => setOpen(false)}
                  className="select-input"
                  style={{ cursor: 'pointer', fontSize: 12 }}
                >
                  {labels.close}
                </button>
                <button
                  onClick={saveNote}
                  disabled={saving}
                  className="select-input"
                  style={{ cursor: 'pointer', fontSize: 12, background: 'var(--primary)', color: '#fff', border: 'none' }}
                >
                  {saving ? '…' : labels.save}
                </button>
              </div>
              {saved && (
                <div style={{ fontSize: 11, color: 'green', marginTop: 4 }}>✓ {labels.saved}</div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}