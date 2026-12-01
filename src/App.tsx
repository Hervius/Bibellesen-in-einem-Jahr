import { useState, useEffect, useMemo } from 'react'
import readingPlan from './data/readingPlan.json'
import { exportMonthPdf, exportMonthExcel, type ExportRow } from './lib/exportMonth'
import { supabase } from './lib/supabase'

type Lang = 'de' | 'fr' | 'en'

function App() {
  const [lang, setLang] = useState<Lang>('de')
  
  const currentRealYear = new Date().getFullYear()
  const START_YEAR = 2026
  const YEARS_SHOWN = 8
  const [year, setYear] = useState(Math.min(Math.max(currentRealYear, START_YEAR), START_YEAR + YEARS_SHOWN - 1))
  
  const [exportMonth, setExportMonth] = useState(new Date().getMonth())
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null)

  // Supabase State
  const [user, setUser] = useState<any>(null)
  const [email, setEmail] = useState('')
  const [loginState, setLoginState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [loginError, setLoginError] = useState('')
  const [doneDays, setDoneDays] = useState<Set<number>>(new Set())

  // Auf Anmeldung hören
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  // Fortschritt laden
  useEffect(() => {
    if (!user) {
      setDoneDays(new Set())
      return
    }
    const fetchProgress = async () => {
      const { data, error } = await supabase
        .from('reading_progress')
        .select('day')
        .eq('user_id', user.id)
        .eq('year', year)
      
      if (data && !error) {
        setDoneDays(new Set(data.map(d => d.day)))
      }
    }
    fetchProgress()
  }, [user, year])

    // --- NEU: Streak (Serie) laden ---
  const [streak, setStreak] = useState(0)

  useEffect(() => {
    if (!user) { setStreak(0); return }
    
    const fetchStreak = async () => {
      const { data, error } = await supabase
        .rpc('get_user_streak', { 
          target_user_id: user.id, 
          target_year: year 
        })
      if (!error && data) setStreak(data)
    }
    fetchStreak()
  }, [user, year, doneDays]) // doneDays als Dependency, damit es sich aktualisiert, wenn du ein Häkchen setzt

  const toggleDay = async (day: number) => {
    if (!user) {
      alert(lang === 'de' ? 'Bitte melde dich an, um deinen Fortschritt zu speichern.' : 'Please log in to save your progress.')
      return
    }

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
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    setLoginState('sending')
    const { error } = await supabase.auth.signInWithOtp({ email })
    if (error) {
      setLoginError(error.message)
      setLoginState('error')
    } else {
      setLoginState('sent')
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  // --- DER INTELLIGENTE ALGORITHMUS ---
  
  const today = new Date()
  const isCurrentYear = today.getFullYear() === year
  
  // Wir erstellen die Zeilen für die Tabelle dynamisch basierend auf dem Jahr
  const rows = useMemo(() => {
    const tempRows = []
    
    // 1. Alle Tage des Jahres ermitteln
    const daysInYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0) ? 366 : 365
    
    // 2. Alle Lesetage (Mo-Sa) im Jahr finden
    const readingDates: Date[] = []
    for (let d = 1; d <= daysInYear; d++) {
      const date = new Date(year, 0, d)
      if (date.getDay() !== 0) { // 0 = Sonntag
        readingDates.push(date)
      }
    }

    // 3. Die 313 Einträge aus dem Plan auf die verfügbaren Lesetage verteilen
    // Wenn das Jahr mehr Lesetage hat (z.B. Schaltjahr), verteilen wir die Einträge gleichmäßig.
    const totalPlanEntries = readingPlan.length
    const totalReadingDays = readingDates.length

    // Wir gehen jeden Tag des Jahres durch (1 bis 365/366)
    for (let d = 1; d <= daysInYear; d++) {
      const date = new Date(year, 0, d)
      const isSunday = date.getDay() === 0
      
      let planEntry = null
      if (!isSunday) {
        // Berechne den Index im Plan basierend auf dem Verhältnis der Lesetage
        const readingDayIndex = readingDates.findIndex(rd => rd.getTime() === date.getTime())
        // Mathematische Verteilung: (aktueller Lesetag / Gesamtlesetage) * Gesamtplaneinträge
        const planIndex = Math.floor((readingDayIndex / totalReadingDays) * totalPlanEntries)
        
        // Fallback, falls der Index durch Rundung überschritten wird
        planEntry = readingPlan[Math.min(planIndex, totalPlanEntries - 1)]
      }

      tempRows.push({
        day: d,
        date,
        isSunday,
        ot: planEntry?.ot || null,
        nt: planEntry?.nt || null
      })
    }
    return tempRows
  }, [year])

  const readingDaysInYear = rows.filter(r => !r.isSunday).length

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
      loginHint: 'Melde dich an, um deinen Fortschritt zu speichern.', emailPlaceholder: 'deine@email.de', sendLink: 'Link senden', 
      sending: 'Sende …', linkSent: 'Link gesendet! Prüfe dein Postfach.', signedInAs: 'Angemeldet als', signOut: 'Abmelden', 
      rest: 'Ruhetag (Sonntag)', 
      hint: 'Gelesen wird von Montag bis Samstag, der Sonntag ist Ruhetag.'
    },
    fr: { 
      tag: 'Jour', datum: 'Date', ot: 'AT', nt: 'NT', done: 'Lu', title: 'Plan de lecture', today: "Aujourd'hui", yearSelect: 'Année:', 
      exportLabel: 'Export:', monthLabel: 'Mois:', exportBusy: 'Création …', exportError: "L'export a échoué.", 
      loginHint: 'Connectez-vous pour enregistrer votre progression.', emailPlaceholder: 'votre@email.fr', sendLink: 'Envoyer le lien', 
      sending: 'Envoi …', linkSent: 'Lien envoyé! Vérifiez votre boîte mail.', signedInAs: 'Connecté en tant que', signOut: 'Se déconnecter', 
      rest: 'Jour de repos (dimanche)',
      hint: 'On lit du lundi au samedi, le dimanche est un jour de repos.'
    },
    en: { 
      tag: 'Day', datum: 'Date', ot: 'OT', nt: 'NT', done: 'Read', title: 'Reading Plan', today: 'Today', yearSelect: 'Year:', 
      exportLabel: 'Export:', monthLabel: 'Month:', exportBusy: 'Creating …', exportError: 'The export failed.', 
      loginHint: 'Sign in to save your progress.', emailPlaceholder: 'your@email.com', sendLink: 'Send link', 
      sending: 'Sending …', linkSent: 'Link sent! Check your inbox.', signedInAs: 'Signed in as', signOut: 'Sign out', 
      rest: 'Rest day (Sunday)',
      hint: 'Read from Monday to Saturday, Sunday is a rest day.'
    }
  }

  const t = translations[lang]

  // Fortschrittsbalken berechnen
  const doneCount = [...doneDays].filter(d => d <= rows.length && !rows.find(r => r.day === d)?.isSunday).length
  const percent = readingDaysInYear > 0 ? Math.round((doneCount / readingDaysInYear) * 100) : 0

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

      if (exportRows.length === 0) {
        alert("Keine Daten für diesen Monat gefunden.")
        setExporting(null)
        return
      }

      const options = {
        title: `${t.title} – ${monthName} ${year}`,
        fileName: `bibelleseplan-${year}-${String(exportMonth + 1).padStart(2, '0')}`,
        labels: { tag: t.tag, datum: t.datum, ot: t.ot, nt: t.nt, done: '✓' },
        rows: exportRows
      }

      if (type === 'pdf') await exportMonthPdf(options)
      else await exportMonthExcel(options)
    } catch (e) {
      console.error(e)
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
      <div style={{ margin: '10px 0', padding: '10px', backgroundColor: '#f0f8ff', borderRadius: '6px', border: '1px solid #cce5ff', fontSize: '14px' }}>
        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span>{t.signedInAs} <strong>{user.email}</strong></span>
            <button onClick={handleLogout} style={{ padding: '4px 8px', cursor: 'pointer' }}>{t.signOut}</button>
          </div>
        ) : loginState === 'sent' ? (
          <span style={{ color: 'green', fontWeight: 'bold' }}>{t.linkSent}</span>
        ) : (
          <form onSubmit={handleLogin} style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span>{t.loginHint}</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.emailPlaceholder} style={{ padding: '5px', fontSize: '14px', borderRadius: '4px', border: '1px solid #ccc' }} />
            <button type="submit" disabled={loginState === 'sending'} style={{ padding: '5px 10px', cursor: 'pointer' }}>
              {loginState === 'sending' ? t.sending : t.sendLink}
            </button>
            {loginState === 'error' && <span style={{ color: 'red' }}>{loginError}</span>}
          </form>
        )}
      </div>

      {/* Fortschritt */}
      <div style={{ margin: '10px 0' }}>
        <div style={{ fontSize: '14px', marginBottom: '4px' }}>
          <strong>{lang === 'de' ? 'Fortschritt' : lang === 'fr' ? 'Progression' : 'Progress'}:</strong> {doneCount} / {readingDaysInYear} ({percent} %)
        </div>
        <div style={{ height: '8px', backgroundColor: '#e0e0e0', borderRadius: '4px', overflow: 'hidden' }}>
          <div style={{ width: `${percent}%`, height: '100%', backgroundColor: '#4caf50', transition: 'width 0.3s' }} />
        </div>
      </div>

              {/* NEU: Streak-Anzeige */}
        {user && (
          <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#e65100', marginTop: '8px' }}>
            🔥 {lang === 'de' ? 'Aktuelle Serie' : lang === 'fr' ? 'Série actuelle' : 'Current streak'}: {streak} {streak === 1 ? (lang === 'de' ? 'Tag' : lang === 'fr' ? 'jour' : 'day') : (lang === 'de' ? 'Tage' : lang === 'fr' ? 'jours' : 'days')} {lang === 'de' ? 'in Folge' : lang === 'fr' ? "d'affilée" : 'in a row'}
          </div>
        )}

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

      {/* Footer / Copyright */}
      <div style={{ marginTop: '30px', paddingTop: '15px', borderTop: '1px solid #ccc', textAlign: 'center', color: '#666', fontSize: '14px' }}>
        © {currentRealYear}{' '}
        <a
          href="https://www.linkedin.com/in/herv%C3%A9-roland-mpoka-mayo/"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#0A66C2', textDecoration: 'none', cursor: 'pointer' }}
        >
          MMpoka
        </a>
      </div>
    </div>
  )
}

export default App