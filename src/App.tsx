import { useState, useEffect, useMemo } from 'react'
import readingPlan from './data/readingPlan.json'
import { exportMonthPdf, exportMonthExcel, type ExportRow } from './lib/exportMonth'
import { useAuth } from './lib/useAuth'
import { supabase } from './lib/supabase'

type Lang = 'de' | 'fr' | 'en'

// Hier kannst du den Login komplett ausblenden, falls gewünscht
const ENABLE_LOGIN = true 

function App() {
  const [lang, setLang] = useState<Lang>('de')
  
  const currentRealYear = new Date().getFullYear()
  const START_YEAR = 2026
  const YEARS_SHOWN = 8
  const [year, setYear] = useState(Math.min(Math.max(currentRealYear, START_YEAR), START_YEAR + YEARS_SHOWN - 1))
  
  const [exportMonth, setExportMonth] = useState(new Date().getMonth())
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null)

  // Auth State
  const { user, signIn, signUp, signOut } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isRegistering, setIsRegistering] = useState(false)
  const [authError, setAuthError] = useState('')

  // Fortschritt (Lokal + Online)
  const [doneDays, setDoneDays] = useState<Set<number>>(new Set())

  // 1. Fortschritt aus dem LocalStorage laden (wenn nicht angemeldet)
  useEffect(() => {
    if (!user) {
      const stored = localStorage.getItem(`progress_${year}`)
      if (stored) setDoneDays(new Set(JSON.parse(stored)))
    }
  }, [user, year])

  // 2. Fortschritt aus Supabase laden (wenn angemeldet)
  useEffect(() => {
    if (!user) return
    const fetchProgress = async () => {
      const { data } = await supabase
        .from('reading_progress')
        .select('day')
        .eq('user_id', user.id)
        .eq('year', year)
      
      if (data) {
        const dbDays = new Set(data.map(d => d.day))
        setDoneDays(dbDays)
        // Lokalen Speicher mit Online-Daten überschreiben (Synchronisation)
        localStorage.setItem(`progress_${year}`, JSON.stringify([...dbDays]))
      }
    }
    fetchProgress()
  }, [user, year])

  // Häkchen setzen (Logik für Lokal und Online)
  const toggleDay = async (day: number) => {
    const newDone = new Set(doneDays)
    const isDone = newDone.has(day)

    if (isDone) newDone.delete(day)
    else newDone.add(day)
    
    setDoneDays(newDone)

    // Immer lokal speichern
    localStorage.setItem(`progress_${year}`, JSON.stringify([...newDone]))

    // Wenn angemeldet, auch in Supabase speichern
    if (user) {
      if (isDone) {
        await supabase.from('reading_progress').delete().match({ user_id: user.id, year, day })
      } else {
        await supabase.from('reading_progress').insert({ user_id: user.id, year, day })
      }
    }
  }

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError('')
    if (isRegistering) {
      const { error } = await signUp(email, password)
      if (error) setAuthError(error.message)
      else alert('Konto erstellt! Du bist jetzt angemeldet.')
    } else {
      const { error } = await signIn(email, password)
      if (error) setAuthError(error.message)
    }
  }

  // --- Intelligente Jahresverteilung ---
  const today = new Date()
  const isCurrentYear = today.getFullYear() === year
  
  const rows = useMemo(() => {
    const tempRows = []
    const daysInYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0) ? 366 : 365
    const readingDates: Date[] = []
    
    for (let d = 1; d <= daysInYear; d++) {
      const date = new Date(year, 0, d)
      if (date.getDay() !== 0) readingDates.push(date) // Sonntage ignorieren
    }

    const totalPlanEntries = readingPlan.length
    const totalReadingDays = readingDates.length

    for (let d = 1; d <= daysInYear; d++) {
      const date = new Date(year, 0, d)
      const isSunday = date.getDay() === 0
      let planEntry = null
      
      if (!isSunday) {
        const readingDayIndex = readingDates.findIndex(rd => rd.getTime() === date.getTime())
        const planIndex = Math.floor((readingDayIndex / totalReadingDays) * totalPlanEntries)
        planEntry = readingPlan[Math.min(planIndex, totalPlanEntries - 1)]
      }

      tempRows.push({ day: d, date, isSunday, ot: planEntry?.ot || null, nt: planEntry?.nt || null })
    }
    return tempRows
  }, [year])

  const readingDaysInYear = rows.filter(r => !r.isSunday).length
  const doneCount = [...doneDays].filter(d => d <= rows.length && !rows.find(r => r.day === d)?.isSunday).length
  const percent = readingDaysInYear > 0 ? Math.round((doneCount / readingDaysInYear) * 100) : 0

  // --- Streak Berechnung (Echtzeit-Serie) ---
  const streak = useMemo(() => {
    if (doneDays.size === 0) return 0

    // Wir suchen den heutigen Tag im aktuellen Jahr
    const todayIndex = rows.findIndex(r => r.date.getDate() === today.getDate() && r.date.getMonth() === today.getMonth())
    
    // Wenn wir in einem vergangenen oder zukünftigen Jahr sind, 
    // nehmen wir den letzten Tag des Jahres als Referenz (oder 0)
    let checkIndex = todayIndex
    if (isCurrentYear && todayIndex === -1) return 0 // Sollte nicht passieren
    if (!isCurrentYear) {
       // Wenn wir ein anderes Jahr anschauen, berechnen wir die Serie bis zum Ende des Jahres
       checkIndex = rows.length - 1
    }

    let currentStreak = 0
    let checking = true

    // Wir gehen rückwärts vom heutigen Tag (oder Jahresende) bis zum Jahresanfang
    for (let i = checkIndex; i >= 0 && checking; i--) {
      const row = rows[i]
      
      // Sonntage ignorieren wir komplett (sie unterbrechen die Serie nicht)
      if (row.isSunday) continue 

      // Wenn der Tag gelesen wurde, zählen wir die Serie hoch
      if (doneDays.has(row.day)) {
        currentStreak++
      } else {
        // Wenn der Tag NICHT gelesen wurde, prüfen wir eine Ausnahme:
        // Wenn es HEUTE ist und noch nicht gelesen wurde, ist die Serie nicht gerissen, 
        // sie zählt einfach bis gestern weiter.
        if (i === todayIndex) {
          continue // Heute noch nicht gelesen, aber Serie bleibt bestehen
        } else {
          // Ein vergangener Tag wurde nicht gelesen -> Serie reißt!
          checking = false 
        }
      }
    }

    return currentStreak
  }, [doneDays, rows, today, isCurrentYear])

  const getDateForDay = (date: Date) => {
    const locale = lang === 'fr' ? 'fr-FR' : lang === 'en' ? 'en-US' : 'de-DE'
    const weekday = date.toLocaleDateString(locale, { weekday: 'short' })
    const dayMonth = date.toLocaleDateString(locale, { day: '2-digit', month: 'short' })
    return `${weekday}, ${dayMonth}`
  }

  const getMonthName = (m: number) => {
    const locale = lang === 'fr' ? 'fr-FR' : lang === 'en' ? 'en-US' : 'de-DE'
    return new Date(year, m, 1).toLocaleDateString(locale, { month: 'long' })
  }

  // Übersetzungen
  const translations = {
    de: { 
      tag: 'Tag', datum: 'Datum', ot: 'AT', nt: 'NT', done: 'Gelesen', title: 'Bibelleseplan', today: 'Heute', yearSelect: 'Jahr:', 
      exportLabel: 'Export:', monthLabel: 'Monat:', exportBusy: 'Wird erstellt …', exportError: 'Der Export ist fehlgeschlagen.', 
      rest: 'Ruhetag (Sonntag)', hint: 'Gelesen wird von Montag bis Samstag.',
      localHint: 'Dein Fortschritt wird nur auf diesem Gerät gespeichert. Melde dich an, um ihn zu synchronisieren.',
      login: 'Anmelden', register: 'Konto erstellen', email: 'E-Mail', password: 'Passwort',
      noAccount: 'Noch kein Konto?', hasAccount: 'Schon ein Konto?', logout: 'Abmelden',
      loggedIn: 'Angemeldet als', streak: 'Aktuelle Serie', days: 'Tage in Folge'
    },
    fr: { 
      tag: 'Jour', datum: 'Date', ot: 'AT', nt: 'NT', done: 'Lu', title: 'Plan de lecture', today: "Aujourd'hui", yearSelect: 'Année:', 
      exportLabel: 'Export:', monthLabel: 'Mois:', exportBusy: 'Création …', exportError: "L'export a échoué.", 
      rest: 'Jour de repos (dimanche)', hint: 'On lit du lundi au samedi.',
      localHint: 'Votre progression est enregistrée uniquement sur cet appareil. Connectez-vous pour la synchroniser.',
      login: 'Connexion', register: 'Créer un compte', email: 'E-mail', password: 'Mot de passe',
      noAccount: 'Pas encore de compte ?', hasAccount: 'Déjà un compte ?', logout: 'Déconnexion',
      loggedIn: 'Connecté en tant que', streak: 'Série actuelle', days: 'jours de suite'
    },
    en: { 
      tag: 'Day', datum: 'Date', ot: 'OT', nt: 'NT', done: 'Read', title: 'Reading Plan', today: 'Today', yearSelect: 'Year:', 
      exportLabel: 'Export:', monthLabel: 'Month:', exportBusy: 'Creating …', exportError: 'The export failed.', 
      rest: 'Rest day (Sunday)', hint: 'Read from Monday to Saturday.',
      localHint: 'Your progress is saved only on this device. Sign in to sync it.',
      login: 'Sign in', register: 'Create account', email: 'Email', password: 'Password',
      noAccount: 'No account yet?', hasAccount: 'Already have an account?', logout: 'Sign out',
      loggedIn: 'Signed in as', streak: 'Current streak', days: 'days in a row'
    }
  }

  const t = translations[lang]

  const handleExport = async (type: 'pdf' | 'excel') => {
    setExporting(type)
    try {
      const monthName = getMonthName(exportMonth)
      const exportRows: ExportRow[] = []

      rows.forEach((row) => {
        if (row.date.getMonth() === exportMonth) {
          exportRows.push({
            dayLabel: String(row.day),
            dateLabel: getDateForDay(row.date),
            ot: row.isSunday ? t.rest : (row.ot ? row.ot[lang] : '—'),
            nt: row.isSunday ? '' : (row.nt ? row.nt[lang] : '—'),
            done: doneDays.has(row.day)
          })
        }
      })

      if (exportRows.length === 0) { alert("Keine Daten."); return }

      const options = {
        title: `${t.title} – ${monthName} ${year}`,
        fileName: `bibelleseplan-${year}-${String(exportMonth + 1).padStart(2, '0')}`,
        labels: { tag: t.tag, datum: t.datum, ot: t.ot, nt: t.nt, done: '✓' },
        rows: exportRows
      }

      if (type === 'pdf') await exportMonthPdf(options)
      else await exportMonthExcel(options)
    } catch (e) {
      alert(t.exportError)
    } finally {
      setExporting(null)
    }
  }

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '10px' }}>
        <h1 style={{ margin: 0 }}>{t.title} {year}</h1>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <div>
            <label style={{ marginRight: '5px', fontWeight: 'bold' }}>{t.yearSelect}</label>
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} style={{ padding: '5px', fontSize: '16px', borderRadius: '4px', border: '1px solid #ccc' }}>
              {Array.from({ length: YEARS_SHOWN }, (_, i) => START_YEAR + i).map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: '5px' }}>
            <button onClick={() => setLang('de')} style={{ padding: '5px 10px', fontWeight: lang === 'de' ? 'bold' : 'normal', cursor: 'pointer' }}>🇩🇪 DE</button>
            <button onClick={() => setLang('fr')} style={{ padding: '5px 10px', fontWeight: lang === 'fr' ? 'bold' : 'normal', cursor: 'pointer' }}>🇫🇷 FR</button>
            <button onClick={() => setLang('en')} style={{ padding: '5px 10px', fontWeight: lang === 'en' ? 'bold' : 'normal', cursor: 'pointer' }}>🇬🇧 EN</button>
          </div>
        </div>
      </div>

      <p style={{ margin: '0 0 10px 0', color: '#555', fontSize: '14px' }}>{t.hint}</p>

      {/* Login Bereich */}
      {ENABLE_LOGIN && (
        <div style={{ margin: '10px 0', padding: '10px', backgroundColor: '#f0f8ff', borderRadius: '6px', border: '1px solid #cce5ff', fontSize: '14px' }}>
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span>{t.loggedIn} <strong>{user.email}</strong></span>
              <button onClick={signOut} style={{ padding: '4px 8px', cursor: 'pointer' }}>{t.logout}</button>
            </div>
          ) : (
            <div>
              <p style={{ margin: '0 0 8px 0', color: '#666' }}>{t.localHint}</p>
              <form onSubmit={handleAuth} style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.email} style={{ padding: '5px', fontSize: '14px', borderRadius: '4px', border: '1px solid #ccc' }} />
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t.password} style={{ padding: '5px', fontSize: '14px', borderRadius: '4px', border: '1px solid #ccc' }} />
                <button type="submit" style={{ padding: '5px 10px', cursor: 'pointer', fontWeight: 'bold' }}>
                  {isRegistering ? t.register : t.login}
                </button>
                <button type="button" onClick={() => setIsRegistering(!isRegistering)} style={{ padding: '5px 10px', cursor: 'pointer', background: 'none', border: 'none', color: '#0066cc', textDecoration: 'underline' }}>
                  {isRegistering ? t.hasAccount : t.noAccount}
                </button>
              </form>
              {authError && <p style={{ color: 'red', margin: '5px 0 0 0' }}>{authError}</p>}
            </div>
          )}
        </div>
      )}

      {/* Fortschritt & Streak */}
      <div style={{ margin: '10px 0' }}>
        <div style={{ fontSize: '14px', marginBottom: '4px' }}>
          <strong>Fortschritt:</strong> {doneCount} / {readingDaysInYear} ({percent} %)
        </div>
        <div style={{ height: '8px', backgroundColor: '#e0e0e0', borderRadius: '4px', overflow: 'hidden' }}>
          <div style={{ width: `${percent}%`, height: '100%', backgroundColor: '#4caf50', transition: 'width 0.3s' }} />
        </div>
        <div style={{ fontSize: '16px', fontWeight: 'bold', color: streak > 0 ? '#e65100' : '#888', marginTop: '8px' }}>
          🔥 {t.streak}: {streak} {t.days}
        </div>
      </div>

      {/* Export-Bereich */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '15px', padding: '10px', backgroundColor: '#f9f9f9', borderRadius: '6px', border: '1px solid #eee' }}>
        <label style={{ fontWeight: 'bold' }}>{t.monthLabel}</label>
        <select value={exportMonth} onChange={(e) => setExportMonth(Number(e.target.value))} style={{ padding: '5px', fontSize: '14px', borderRadius: '4px', border: '1px solid #ccc' }}>
          {Array.from({ length: 12 }, (_, m) => m).map(m => <option key={m} value={m}>{getMonthName(m)}</option>)}
        </select>
        <span style={{ fontWeight: 'bold', marginLeft: '10px' }}>{t.exportLabel}</span>
        <button onClick={() => handleExport('pdf')} disabled={exporting !== null} style={{ padding: '6px 12px', cursor: exporting ? 'wait' : 'pointer', backgroundColor: '#e74c3c', color: 'white', border: 'none', borderRadius: '4px' }}>
          {exporting === 'pdf' ? t.exportBusy : 'PDF'}
        </button>
        <button onClick={() => handleExport('excel')} disabled={exporting !== null} style={{ padding: '6px 12px', cursor: exporting ? 'wait' : 'pointer', backgroundColor: '#27ae60', color: 'white', border: 'none', borderRadius: '4px' }}>
          {exporting === 'excel' ? t.exportBusy : 'Excel'}
        </button>
      </div>

      {/* Tabelle */}
      <div style={{ flex: 1 }}>
        <table border={1} cellPadding={8} style={{ borderCollapse: 'collapse', width: '100%', textAlign: 'left' }}>
          <thead style={{ backgroundColor: '#f0f0f0' }}>
            <tr>
              <th style={{ width: '60px', textAlign: 'center' }}>{t.tag}</th>
              <th style={{ width: '120px' }}>{t.datum}</th>
              <th>{t.ot}</th>
              <th>{t.nt}</th>
              <th style={{ width: '80px', textAlign: 'center' }}>{t.done}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isToday = isCurrentYear && row.date.getDate() === today.getDate() && row.date.getMonth() === today.getMonth()
              const isDone = doneDays.has(row.day)
              
              let background = 'transparent'
              if (isToday) background = '#fff9c4'
              else if (row.isSunday) background = '#f5f5f5'
              else if (isDone) background = '#e8f5e9'

              return (
                <tr key={row.day} style={{ backgroundColor: background, fontWeight: isToday ? 'bold' : 'normal', color: row.isSunday ? '#888' : 'inherit', fontStyle: row.isSunday ? 'italic' : 'normal' }}>
                  <td style={{ textAlign: 'center' }}>
                    {row.day}
                    {isToday && <span style={{ marginLeft: '5px', fontSize: '10px', backgroundColor: '#ff9800', color: 'white', padding: '2px 5px', borderRadius: '10px' }}>{t.today}</span>}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>{getDateForDay(row.date)}</td>
                  
                  {row.isSunday ? (
                    <td colSpan={2}>{t.rest}</td>
                  ) : (
                    <>
                      <td>{row.ot ? row.ot[lang] : '—'}</td>
                      <td>{row.nt ? row.nt[lang] : '—'}</td>
                    </>
                  )}

                  <td style={{ textAlign: 'center' }}>
                    {!row.isSunday && (
                      <input 
                        type="checkbox" 
                        checked={isDone} 
                        onChange={() => toggleDay(row.day)} 
                        style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      />
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div style={{ marginTop: '30px', paddingTop: '15px', borderTop: '1px solid #ccc', textAlign: 'center', color: '#666', fontSize: '14px' }}>
        © {currentRealYear} <a href="https://www.linkedin.com/in/herv%C3%A9-roland-mpoka-mayo/" target="_blank" rel="noopener noreferrer" style={{ color: '#0A66C2', textDecoration: 'none' }}>MMpoka</a>
      </div>

    </div>
  )
}

export default App