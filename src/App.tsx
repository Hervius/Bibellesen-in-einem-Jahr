import { useState, useEffect, useMemo } from 'react'
import readingPlan from './data/readingPlan.json'
import { exportMonthPdf, exportMonthExcel, type ExportRow } from './lib/exportMonth'
import { useAuth } from './lib/useAuth'
import { supabase } from './lib/supabase'
import { Dashboard } from './components/Dashboard'
import { BibleAudioPlayer, BOOKS } from './components/BibleAudioPlayer'
import { MonthOverview } from './components/MonthOverview'
import { ProfileEditor } from './components/ProfileEditor'
import { WordOfDay } from './components/WordOfDay'
import { DayNote } from './components/DayNote'
import { UpdatePassword } from './components/UpdatePassword'
import { DayReading } from './components/DayReading'
import { InstallPWA } from './components/InstallPWA'
import { UpdatePrompt } from './components/UpdatePrompt'
import { LegalPages } from './components/LegalPages'
import { AboutPage } from './components/AboutPage'
import { FounderPage } from './components/FounderPage'
import { PrivacyPage } from './components/PrivacyPage'
import { ContactPage } from './components/ContactPage'
import { ImprintPage } from './components/ImprintPage'
import { MyHighlights } from './components/MyHighlights'
import { BottomNav } from './components/BottomNav'
import './App.css'

type Lang = 'de' | 'fr' | 'en'

const LANGUAGES: { code: Lang; label: string }[] = [
  { code: 'de', label: 'Deutsch' },
  { code: 'fr', label: 'Français' },
  { code: 'en', label: 'English' },
]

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
  const [showForgotPassword, setShowForgotPassword] = useState(false)

  const [doneDays, setDoneDays] = useState<Set<number>>(new Set())
  const [noteDays, setNoteDays] = useState<Set<number>>(new Set())
  const [devotion, setDevotion] = useState<{ verse: string, thought: string } | null>(null)

  const [audioBook, setAudioBook] = useState('GEN')
  const [audioChapter, setAudioChapter] = useState(1)

  const [selectedMonth, setSelectedMonth] = useState<number | null>(null)
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const [dashboardRefreshKey, setDashboardRefreshKey] = useState(0)

  const [themeMode, setThemeMode] = useState<'system' | 'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'system'
    return (localStorage.getItem('theme-mode') as any) || 'system'
  })

  // Bottom-Navigation: aktiver Tab
  const [activeTab, setActiveTab] = useState<'home' | 'read' | 'highlights' | 'profile'>('home')

  useEffect(() => {
    const root = document.documentElement
    const apply = () => {
      const effective = themeMode === 'system'
        ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : themeMode
      root.setAttribute('data-theme', effective)
    }
    apply()
    localStorage.setItem('theme-mode', themeMode)
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [themeMode])

  useEffect(() => {
    if (!user) {
      setDoneDays(new Set())
      return
    }
    const fetchProgress = async () => {
      const { data } = await supabase.from('reading_progress').select('day').eq('user_id', user.id).eq('year', year)
      if (data) {
        setDoneDays(new Set(data.map(d => d.day)))
      }
    }
    fetchProgress()
  }, [user, year])

  useEffect(() => {
    if (!user) {
      setNoteDays(new Set())
      return
    }
    supabase
      .from('reading_notes')
      .select('day')
      .eq('user_id', user.id)
      .eq('year', year)
      .then(({ data }) => {
        if (data) setNoteDays(new Set(data.map((d: any) => d.day)))
      })
  }, [user, year])

  const toggleDay = async (day: number) => {
    if (!user) return
    const newDone = new Set(doneDays)
    const isDone = newDone.has(day)
    if (isDone) newDone.delete(day)
    else newDone.add(day)
    setDoneDays(newDone)

    if (isDone) {
      await supabase.from('reading_progress').delete().match({ user_id: user.id, year, day })
    } else {
      await supabase.from('reading_progress').insert({ user_id: user.id, year, day })
    }
    setDashboardRefreshKey(k => k + 1)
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

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) { alert('Bitte E-Mail eingeben'); return }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'https://bibellesen-in-einem-jahr.vercel.app/update-password'
    })
    if (error) alert('Fehler: ' + error.message)
    else {
      alert('E-Mail zum Zurücksetzen des Passworts wurde gesendet. Bitte prüfe deinen Posteingang.')
      setShowForgotPassword(false)
    }
  }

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

  useEffect(() => {
    const start = new Date(year, 0, 0)
    const diff = new Date().getTime() - start.getTime()
    const currentDay = Math.floor(diff / (1000 * 60 * 60 * 24))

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
    de: { tag: 'Tag', datum: 'Datum', ot: 'AT', nt: 'NT', done: 'Gelesen', note: 'Notiz', title: 'Bibelleseplan', today: 'Heute', yearSelect: 'Jahr:', exportLabel: 'Export:', monthLabel: 'Monat:', exportBusy: 'Wird erstellt …', exportError: 'Der Export ist fehlgeschlagen.', rest: 'Ruhetag (Sonntag)', hint: 'Gelesen wird von Montag bis Samstag.', localHint: 'Bitte melde dich an, um deinen Fortschritt zu speichern.', login: 'Anmelden', register: 'Konto erstellen', email: 'E-Mail', password: 'Passwort', noAccount: 'Noch kein Konto?', hasAccount: 'Schon ein Konto?', logout: 'Abmelden', loggedIn: 'Angemeldet als', streak: 'Aktuelle Serie', days: 'Tage in Folge', devotionTitle: 'Andacht für heute', loginToTrack: 'Bitte melde dich an, um Häkchen zu setzen.', dashboardTitle: 'Fortschritt der Community', audioTitle: 'Audio-Bibel', audioBook: 'Buch', audioChapter: 'Kapitel', backToMonths: 'Zurück zur Monatsübersicht' },
    fr: { tag: 'Jour', datum: 'Date', ot: 'AT', nt: 'NT', done: 'Lu', note: 'Note', title: 'Plan de lecture', today: "Aujourd'hui", yearSelect: 'Année:', exportLabel: 'Export:', monthLabel: 'Mois:', exportBusy: 'Création …', exportError: "L'export a échoué.", rest: 'Jour de repos (dimanche)', hint: 'On lit du lundi au samedi.', localHint: 'Connectez-vous pour enregistrer votre progression.', login: 'Connexion', register: 'Créer un compte', email: 'E-mail', password: 'Mot de passe', noAccount: 'Pas encore de compte ?', hasAccount: 'Déjà un compte ?', logout: 'Déconnexion', loggedIn: 'Connecté en tant que', streak: 'Série actuelle', days: 'jours de suite', devotionTitle: "Méditation du jour", loginToTrack: 'Connectez-vous pour cocher des jours.', dashboardTitle: 'Progression de la communauté', audioTitle: 'Bible audio', audioBook: 'Livre', audioChapter: 'Chapitre', backToMonths: 'Retour à la vue mensuelle' },
    en: { tag: 'Day', datum: 'Date', ot: 'OT', nt: 'NT', done: 'Read', note: 'Note', title: 'Reading Plan', today: 'Today', yearSelect: 'Year:', exportLabel: 'Export:', monthLabel: 'Month:', exportBusy: 'Creating …', exportError: 'The export failed.', rest: 'Rest day (Sunday)', hint: 'Read from Monday to Saturday.', localHint: 'Sign in to save your progress.', login: 'Sign in', register: 'Create account', email: 'Email', password: 'Password', noAccount: 'No account yet?', hasAccount: 'Already have an account?', logout: 'Sign out', loggedIn: 'Signed in as', streak: 'Current streak', days: 'days in a row', devotionTitle: 'Daily Devotion', loginToTrack: 'Please sign in to check off days.', dashboardTitle: 'Community Progress', audioTitle: 'Audio Bible', audioBook: 'Book', audioChapter: 'Chapter', backToMonths: 'Back to monthly overview' }
  }

  const t = translations[lang]

  const getBookName = (b: { id: string; name: string | { de: string; fr: string; en: string } }) => {
    if (typeof b.name === 'string') return b.name
    return b.name[lang] ?? b.name.en
  }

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

  const path = typeof window !== 'undefined' ? window.location.pathname : ''
  if (path === '/about') return <AboutPage lang={lang} />
  if (path === '/founder') return <FounderPage lang={lang} />
  if (path === '/privacy') return <PrivacyPage lang={lang} />
  if (path === '/contact') return <ContactPage lang={lang} />
  if (path === '/imprint') return <ImprintPage lang={lang} />
  if (path === '/highlights') {
    return (
      <div className="app-container">
        <MyHighlights
          lang={lang}
          userId={user?.id ?? null}
          onBack={() => { window.location.href = '/' }}
        />
      </div>
    )
  }
  if (path === '/update-password') {
    return (
      <div className="app-container">
        <header className="header">
          <h1>{lang === 'de' ? 'Passwort zurücksetzen' : lang === 'fr' ? 'Réinitialiser le mot de passe' : 'Reset password'}</h1>
        </header>
        <UpdatePassword lang={lang} />
      </div>
    )
  }

  // Tagesansicht (nur wenn Tab = read und Tag ausgewählt)
  if (activeTab === 'read' && selectedMonth !== null && selectedDay !== null) {
    const row = rows.find(r => r.day === selectedDay)
    if (row) {
      return (
        <div className="app-container">
          <DayReading
            lang={lang}
            day={selectedDay}
            dateLabel={getDateForDay(row.date)}
            ot={row.ot}
            nt={row.nt}
            isDone={doneDays.has(selectedDay)}
            userId={user?.id ?? null}
            onAllRead={() => {
              toggleDay(selectedDay)
              setSelectedDay(null)
            }}
            onBack={() => setSelectedDay(null)}
          />
          <BottomNav active={activeTab} onChange={setActiveTab} lang={lang} />
        </div>
      )
    }
  }

  return (
    <div className="app-container">

      <header className="header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img src="/logo.png" alt="Logo" style={{ height: '40px', width: 'auto' }} />
          <h1>{t.title} {year}</h1>
        </div>
        <div className="controls">
          <select className="select-input" value={year} onChange={(e) => { setYear(Number(e.target.value)); setSelectedMonth(null); setSelectedDay(null) }}>
            {Array.from({ length: YEARS_SHOWN }, (_, i) => START_YEAR + i).map(y => <option key={y} value={y}>{y}</option>)}
          </select>

          <select
            className="select-input"
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
            style={{ fontWeight: 600 }}
          >
            {LANGUAGES.map(l => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>

          <div style={{ display: 'flex', gap: 4 }}>
            <InstallPWA lang={lang} />
            {(['system', 'light', 'dark'] as const).map(m => (
              <button
                key={m}
                onClick={() => setThemeMode(m)}
                className={`lang-btn ${themeMode === m ? 'active' : ''}`}
                title={m === 'system' ? 'System' : m === 'light' ? 'Hell' : 'Dunkel'}
              >
                {m === 'system' ? '🖥️' : m === 'light' ? '☀️' : '🌙'}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* TAB: Start */}
      {activeTab === 'home' && (
        <>
          <p style={{ color: 'var(--text-muted)', marginTop: 0, fontSize: '14px' }}>{t.hint}</p>

          {ENABLE_LOGIN && (
            <div className="card auth-box">
              {user ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span>{t.loggedIn} <strong>{user.email}</strong></span>
                  <button onClick={signOut} className="select-input" style={{ cursor: 'pointer' }}>{t.logout}</button>
                </div>
              ) : showForgotPassword ? (
                <div style={{ width: '100%' }}>
                  <p style={{ margin: '0 0 8px 0', color: 'var(--text-muted)' }}>
                    {lang === 'de' ? 'Gib deine E-Mail ein, um ein neues Passwort zu setzen.' : lang === 'fr' ? 'Entre ton e-mail pour définir un nouveau mot de passe.' : 'Enter your email to set a new password.'}
                  </p>
                  <form onSubmit={handleForgotPassword} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <input type="email" className="select-input" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.email} />
                    <button type="submit" className="select-input" style={{ backgroundColor: 'var(--primary)', color: 'white', border: 'none', fontWeight: 'bold' }}>
                      {lang === 'de' ? 'Link senden' : lang === 'fr' ? 'Envoyer le lien' : 'Send link'}
                    </button>
                    <button type="button" onClick={() => setShowForgotPassword(false)} style={{ padding: '8px', background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', textDecoration: 'underline' }}>
                      {lang === 'de' ? 'Zurück' : lang === 'fr' ? 'Retour' : 'Back'}
                    </button>
                  </form>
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
                    <button type="button" onClick={() => setShowForgotPassword(true)} style={{ padding: '8px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', textDecoration: 'underline', fontSize: 13 }}>
                      {lang === 'de' ? 'Passwort vergessen?' : lang === 'fr' ? 'Mot de passe oublié ?' : 'Forgot password?'}
                    </button>
                  </form>
                  {authError && <p style={{ color: 'red', margin: '5px 0 0 0', fontSize: 14 }}>{authError}</p>}
                </div>
              )}
            </div>
          )}

          {user && (
            <ProfileEditor
              userId={user.id}
              lang={lang}
              onProfileUpdated={() => setDashboardRefreshKey(k => k + 1)}
            />
          )}

          {devotion && (
            <div className="card devotion-box">
              <h3>{t.devotionTitle}</h3>
              <p className="devotion-verse">{devotion.verse}</p>
              <p style={{ margin: 0 }}>{devotion.thought}</p>
            </div>
          )}

          {!user && (
            <div style={{ backgroundColor: '#fef9c3', color: '#854d0e', padding: '12px', borderRadius: '8px', marginBottom: '15px', textAlign: 'center', fontWeight: 'bold' }}>
              ⚠️ {t.loginToTrack}
            </div>
          )}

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

          <div
            className="top-grid"
            style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 16, marginTop: 16 }}
          >
            <div className="card">
              <h3 style={{ marginTop: 0 }}>{t.audioTitle}</h3>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12, alignItems: 'center' }}>
                <label style={{ fontSize: 13, color: 'var(--text-muted)' }}>{t.audioBook}:</label>
                <select className="select-input" value={audioBook} onChange={(e) => { setAudioBook(e.target.value); setAudioChapter(1) }}>
                  {BOOKS.map(b => (
                    <option key={b.id} value={b.id}>{getBookName(b)}</option>
                  ))}
                </select>
                <label style={{ fontSize: 13, color: 'var(--text-muted)' }}>{t.audioChapter}:</label>
                <input type="number" className="select-input" min={1} max={150} value={audioChapter}
                  onChange={(e) => setAudioChapter(Math.max(1, Number(e.target.value)))} style={{ width: 80 }} />
              </div>
              <BibleAudioPlayer lang={lang} bookId={audioBook} chapter={audioChapter} />
            </div>

            <div className="card">
              {user && (
                <>
                  <Dashboard key={dashboardRefreshKey} year={year} totalDays={readingDaysInYear} currentUserId={user.id} />
                  <hr style={{ margin: '12px 0', border: 'none', borderTop: '1px solid var(--border)' }} />
                </>
              )}
              <WordOfDay year={year} lang={lang} />
            </div>
          </div>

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

          {selectedMonth === null ? (
            <MonthOverview year={year} rows={rows} doneDays={doneDays} lang={lang} onSelectMonth={(m) => setSelectedMonth(m)} />
          ) : (
            <>
              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: 12 }}>
                <button onClick={() => setSelectedMonth(null)} className="select-input" style={{ cursor: 'pointer' }}>
                  ← {t.backToMonths}
                </button>
                <strong style={{ fontSize: 16 }}>
                  {new Date(year, selectedMonth, 1).toLocaleDateString(
                    lang === 'fr' ? 'fr-FR' : lang === 'en' ? 'en-US' : 'de-DE',
                    { month: 'long', year: 'numeric' }
                  )}
                </strong>
              </div>

              <div className="table-responsive">
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: '60px', textAlign: 'center' }}>{t.tag}</th>
                      <th style={{ width: '120px' }}>{t.datum}</th>
                      <th>{t.ot}</th>
                      <th>{t.nt}</th>
                      <th style={{ width: '80px', textAlign: 'center' }}>{t.done}</th>
                      <th style={{ width: '70px', textAlign: 'center' }}>{t.note}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows
                      .filter(row => row.date.getMonth() === selectedMonth)
                      .map((row) => {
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
                                <td data-label={t.ot}>
                                  <button
                                    onClick={() => { setSelectedDay(row.day); setActiveTab('read') }}
                                    style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', textDecoration: 'underline', padding: 0, font: 'inherit', textAlign: 'left' }}
                                    title="Start Reading"
                                  >
                                    {row.ot ? row.ot[lang] : '—'}
                                  </button>
                                </td>
                                <td data-label={t.nt}>{row.nt ? row.nt[lang] : '—'}</td>
                              </>
                            )}

                            <td data-label={t.done} style={{ textAlign: 'center' }}>
                              {!row.isSunday && (
                                <input type="checkbox" className="checkbox-input" checked={isDone}
                                  onChange={() => toggleDay(row.day)} disabled={!user}
                                  style={{ opacity: !user ? 0.3 : 1, cursor: !user ? 'not-allowed' : 'pointer' }} />
                              )}
                            </td>

                            <td data-label={t.note} style={{ textAlign: 'center' }}>
                              {!row.isSunday && user && (
                                <DayNote userId={user.id} year={year} day={row.day} lang={lang}
                                  hasNote={noteDays.has(row.day)}
                                  onSaved={() => setNoteDays(prev => new Set(prev).add(row.day))} />
                              )}
                            </td>
                          </tr>
                        )
                      })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}

      {/* TAB: Lesen */}
      {activeTab === 'read' && (
        <div className="card" style={{ textAlign: 'center', padding: 24 }}>
          <p style={{ color: 'var(--text-muted)' }}>
            {lang === 'de' ? 'Wähle einen Tag in der Monatsübersicht, um zu lesen.' : lang === 'fr' ? 'Choisis un jour dans la vue mensuelle pour lire.' : 'Select a day in the monthly overview to read.'}
          </p>
          <button className="select-input" onClick={() => setActiveTab('home')} style={{ cursor: 'pointer' }}>
            ← {lang === 'de' ? 'Zur Monatsübersicht' : lang === 'fr' ? 'Vers la vue mensuelle' : 'To monthly overview'}
          </button>
        </div>
      )}

      {/* TAB: Markierungen */}
      {activeTab === 'highlights' && (
        <MyHighlights lang={lang} userId={user?.id ?? null} onBack={() => setActiveTab('home')} />
      )}

      {/* TAB: Profil */}
      {activeTab === 'profile' && (
        <div className="card" style={{ maxWidth: 720, margin: '0 auto' }}>
          <h2 style={{ marginTop: 0 }}>{lang === 'de' ? 'Profil' : lang === 'fr' ? 'Profil' : 'Profile'}</h2>
          {user ? (
            <>
              <ProfileEditor userId={user.id} lang={lang} onProfileUpdated={() => setDashboardRefreshKey(k => k + 1)} />
              <button onClick={signOut} className="select-input" style={{ cursor: 'pointer', marginTop: 12 }}>
                {t.logout}
              </button>
            </>
          ) : (
            <p>{lang === 'de' ? 'Bitte melde dich an.' : lang === 'fr' ? 'Connecte-toi.' : 'Please sign in.'}</p>
          )}
        </div>
      )}

      <LegalPages lang={lang} />
      <UpdatePrompt />

      <footer style={{ marginTop: '30px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
        © {currentRealYear} <a href="https://www.linkedin.com/in/herv%C3%A9-roland-mpoka-mayo/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)', textDecoration: 'none' }}>MMpoka</a>
      </footer>

      <BottomNav active={activeTab} onChange={setActiveTab} lang={lang} />
    </div>
  )
}

export default App