import { useState, useEffect, useMemo } from 'react'
import readingPlan from './data/readingPlan.json'
import { exportMonthPdf, exportMonthExcel, type ExportRow } from './lib/exportMonth'
import { useAuth } from './lib/useAuth'
import { supabase } from './lib/supabase'
import './App.css' // Das neue CSS laden

type Lang = 'de' | 'fr' | 'en'

const ENABLE_LOGIN = true 

function App() {
  const [lang, setLang] = useState<Lang>('de')
  
  const currentRealYear = new Date().getFullYear()
  const START_YEAR = 2026
  const YEARS_SHOWN = 8
  const [year, setYear] = useState(Math.min(Math.max(currentRealYear, START_YEAR), START_YEAR + YEARS_SHOWN - 1))
  
  const [exportMonth, setExportMonth] = useState(new Date().getMonth())
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null)

  const { user, signIn, signUp, signOut } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isRegistering, setIsRegistering] = useState(false)
  const [authError, setAuthError] = useState('')

  const [doneDays, setDoneDays] = useState<Set<number>>(new Set())
  
  // Andacht State
  const [devotion, setDevotion] = useState<{verse: string, thought: string} | null>(null)

  // Fortschritt laden
  useEffect(() => {
    if (!user) {
      const stored = localStorage.getItem(`progress_${year}`)
      if (stored) setDoneDays(new Set(JSON.parse(stored)))
    }
  }, [user, year])

  useEffect(() => {
    if (!user) return
    const fetchProgress = async () => {
      const { data } = await supabase.from('reading_progress').select('day').eq('user_id', user.id).eq('year', year)
      if (data) {
        const dbDays = new Set(data.map(d => d.day))
        setDoneDays(dbDays)
        localStorage.setItem(`progress_${year}`, JSON.stringify([...dbDays]))
      }
    }
    fetchProgress()
  }, [user, year])

  const toggleDay = async (day: number) => {
    // NEU: Wenn nicht angemeldet, abbrechen
    if (!user) return 
    const newDone = new Set(doneDays)
    const isDone = newDone.has(day)
    if (isDone) newDone.delete(day)
    else newDone.add(day)
    setDoneDays(newDone)
    localStorage.setItem(`progress_${year}`, JSON.stringify([...newDone]))

    if (user) {
      if (isDone) await supabase.from('reading_progress').delete().match({ user_id: user.id, year, day })
      else await supabase.from('reading_progress').insert({ user_id: user.id, year, day })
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

  // Jahr und Plan berechnen
  const today = new Date()
  const isCurrentYear = today.getFullYear() === year
  
  const rows = useMemo(() => {
    const tempRows = []
    const daysInYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0) ? 366 : 365
    const readingDates: Date[] = []
    
    for (let d = 1; d <= daysInYear; d++) {
      const date = new Date(year, 0, d)
      if (date.getDay() !== 0) readingDates.push(date)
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

  // Andacht laden
  useEffect(() => {
    const start = new Date(year, 0, 0)
    const diff = new Date().getTime() - start.getTime()
    const currentDay = Math.floor(diff / (1000 * 60 * 60 * 24))
    
    // Nur laden, wenn wir im aktuellen Jahr sind und der Tag gültig ist
    if (isCurrentYear && currentDay > 0 && currentDay <= 366) {
      supabase.from('daily_devotions').select('verse, thought').eq('day', currentDay).single()
        .then(({ data }) => { if (data) setDevotion(data) })
    } else {
      setDevotion(null)
    }
  }, [year, isCurrentYear])

  const readingDaysInYear = rows.filter(r => !r.isSunday).length
  const doneCount = [...doneDays].filter(d => d <= rows.length && !rows.find(r => r.day === d)?.isSunday).length
  const percent = readingDaysInYear > 0 ? Math.round((doneCount / readingDaysInYear) * 100) : 0

  // Streak
  const streak = useMemo(() => {
    if (doneDays.size === 0) return 0
    const validReadDays = rows.map((row, index) => ({ ...row, index })).filter(r => doneDays.has(r.day) && !r.isSunday)
    if (validReadDays.length === 0) return 0
    const lastReadIndex = validReadDays[validReadDays.length - 1].index
    let currentStreak = 0
    let checking = true
    for (let i = lastReadIndex; i >= 0 && checking; i--) {
      const row = rows[i]
      if (row.isSunday) continue 
      if (doneDays.has(row.day)) currentStreak++
      else checking = false 
    }
    return currentStreak
  }, [doneDays, rows])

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

  const translations = {
    de: { tag: 'Tag', datum: 'Datum', ot: 'AT', nt: 'NT', done: 'Gelesen', title: 'Bibelleseplan', today: 'Heute', yearSelect: 'Jahr:', exportLabel: 'Export:', monthLabel: 'Monat:', exportBusy: 'Wird erstellt …', exportError: 'Der Export ist fehlgeschlagen.', rest: 'Ruhetag (Sonntag)', hint: 'Gelesen wird von Montag bis Samstag.', localHint: 'Dein Fortschritt wird lokal gespeichert. Melde dich an, um ihn zu synchronisieren.', login: 'Anmelden', register: 'Konto erstellen', email: 'E-Mail', password: 'Passwort', noAccount: 'Noch kein Konto?', hasAccount: 'Schon ein Konto?', logout: 'Abmelden', loggedIn: 'Angemeldet als', streak: 'Aktuelle Serie', days: 'Tage in Folge', devotionTitle: 'Andacht für heute' },
    fr: { tag: 'Jour', datum: 'Date', ot: 'AT', nt: 'NT', done: 'Lu', title: 'Plan de lecture', today: "Aujourd'hui", yearSelect: 'Année:', exportLabel: 'Export:', monthLabel: 'Mois:', exportBusy: 'Création …', exportError: "L'export a échoué.", rest: 'Jour de repos (dimanche)', hint: 'On lit du lundi au samedi.', localHint: 'Votre progression est enregistrée localement. Connectez-vous pour la synchroniser.', login: 'Connexion', register: 'Créer un compte', email: 'E-mail', password: 'Mot de passe', noAccount: 'Pas encore de compte ?', hasAccount: 'Déjà un compte ?', logout: 'Déconnexion', loggedIn: 'Connecté en tant que', streak: 'Série actuelle', days: 'jours de suite', devotionTitle: "Méditation du jour" },
    en: { tag: 'Day', datum: 'Date', ot: 'OT', nt: 'NT', done: 'Read', title: 'Reading Plan', today: 'Today', yearSelect: 'Year:', exportLabel: 'Export:', monthLabel: 'Month:', exportBusy: 'Creating …', exportError: 'The export failed.', rest: 'Rest day (Sunday)', hint: 'Read from Monday to Saturday.', localHint: 'Your progress is saved locally. Sign in to sync it.', login: 'Sign in', register: 'Create account', email: 'Email', password: 'Password', noAccount: 'No account yet?', hasAccount: 'Already have an account?', logout: 'Sign out', loggedIn: 'Signed in as', streak: 'Current streak', days: 'days in a row', devotionTitle: 'Daily Devotion' }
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
    <div className="app-container">
      
      {/* Header */}
      <header className="header">
        <h1>{t.title} {year}</h1>
        <div className="controls">
          <select className="select-input" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {Array.from({ length: YEARS_SHOWN }, (_, i) => START_YEAR + i).map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <div className="lang-buttons">
            <button className={`lang-btn ${lang === 'de' ? 'active' : ''}`} onClick={() => setLang('de')}>DE</button>
            <button className={`lang-btn ${lang === 'fr' ? 'active' : ''}`} onClick={() => setLang('fr')}>FR</button>
            <button className={`lang-btn ${lang === 'en' ? 'active' : ''}`} onClick={() => setLang('en')}>EN</button>
          </div>
        </div>
      </header>

      <p style={{ color: 'var(--text-muted)', marginTop: 0, fontSize: '14px' }}>{t.hint}</p>

      {/* Login */}
      {ENABLE_LOGIN && (
        <div className="card auth-box">
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span>{t.loggedIn} <strong>{user.email}</strong></span>
              <button onClick={signOut} className="select-input" style={{ cursor: 'pointer' }}>{t.logout}</button>
            </div>
          ) : (
            <div style={{ width: '100%' }}>
              <p style={{ margin: '0 0 8px 0', color: 'var(--text-muted)' }}>{t.localHint}</p>
              <form onSubmit={handleAuth} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <input type="email" className="select-input" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.email} />
                <input type="password" className="select-input" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t.password} />
                <button type="submit" className="select-input" style={{ backgroundColor: 'var(--primary)', color: 'white', border: 'none', fontWeight: 'bold' }}>
                  {isRegistering ? t.register : t.login}
                </button>
                <button type="button" onClick={() => setIsRegistering(!isRegistering)} style={{ padding: '8px', background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', textDecoration: 'underline' }}>
                  {isRegistering ? t.hasAccount : t.noAccount}
                </button>
              </form>
              {authError && <p style={{ color: 'red', margin: '5px 0 0 0', fontSize: '14px' }}>{authError}</p>}
            </div>
          )}
        </div>
      )}

      {/* Andacht */}
      {devotion && (
        <div className="card devotion-box">
          <h3>{t.devotionTitle}</h3>
          <p className="devotion-verse">{devotion.verse}</p>
          <p style={{ margin: 0 }}>{devotion.thought}</p>
        </div>
      )}

      {/* Fortschritt */}
      <div className="card progress-container">
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', fontWeight: 'bold' }}>
          <span>{lang === 'de' ? 'Fortschritt' : lang === 'fr' ? 'Progression' : 'Progress'}</span>
          <span>{doneCount} / {readingDaysInYear} ({percent} %)</span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${percent}%` }} />
        </div>
        <div className="streak-badge">
          🔥 {t.streak}: {streak} {t.days}
        </div>
      </div>

      {/* Export */}
      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <select className="select-input" value={exportMonth} onChange={(e) => setExportMonth(Number(e.target.value))}>
          {Array.from({ length: 12 }, (_, m) => m).map(m => <option key={m} value={m}>{getMonthName(m)}</option>)}
        </select>
        <button onClick={() => handleExport('pdf')} disabled={exporting !== null} className="select-input" style={{ backgroundColor: '#ef4444', color: 'white', border: 'none', cursor: 'pointer' }}>
          {exporting === 'pdf' ? t.exportBusy : 'PDF'}
        </button>
        <button onClick={() => handleExport('excel')} disabled={exporting !== null} className="select-input" style={{ backgroundColor: '#22c55e', color: 'white', border: 'none', cursor: 'pointer' }}>
          {exporting === 'excel' ? t.exportBusy : 'Excel'}
        </button>
      </div>

      {/* Tabelle */}
      <div className="table-responsive">
        <table>
          <thead>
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
              
              let rowClass = ''
              if (isToday) rowClass = 'row-today'
              else if (row.isSunday) rowClass = 'row-sunday'
              else if (isDone) rowClass = 'row-done'

              return (
                <tr key={row.day} className={rowClass}>
                  <td data-label={t.tag} style={{ textAlign: 'center' }}>
                    {row.day}
                    {isToday && <span style={{ marginLeft: '5px', fontSize: '10px', backgroundColor: '#f59e0b', color: 'white', padding: '2px 6px', borderRadius: '10px' }}>{t.today}</span>}
                  </td>
                  <td data-label={t.datum}>{getDateForDay(row.date)}</td>
                  
                  {row.isSunday ? (
                    <td colSpan={2} data-label={t.ot}>{t.rest}</td>
                  ) : (
                    <>
                      <td data-label={t.ot}>{row.ot ? row.ot[lang] : '—'}</td>
                      <td data-label={t.nt}>{row.nt ? row.nt[lang] : '—'}</td>
                    </>
                  )}

                  <td data-label={t.done} style={{ textAlign: 'center' }}>
                    {!row.isSunday && (
                      <input 
                        type="checkbox" 
                        className="checkbox-input"
                        checked={isDone} 
                        onChange={() => toggleDay(row.day)} 
                        disabled={!user} // NEU: Deaktiviert, wenn kein User da ist
                        title={!user ? "Bitte melde dich an, um Häkchen zu setzen." : ""} // NEU: Tooltip
                        style={{ opacity: !user ? 0.3 : 1, cursor: !user ? 'not-allowed' : 'pointer' }} // NEU: Optik
                      />
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <footer style={{ marginTop: '30px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
        © {currentRealYear} <a href="https://www.linkedin.com/in/herv%C3%A9-roland-mpoka-mayo/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)', textDecoration: 'none' }}>MMpoka</a>
      </footer>

    </div>
  )
}

export default App