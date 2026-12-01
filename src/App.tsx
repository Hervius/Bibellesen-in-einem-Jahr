import { useState, useMemo } from 'react'
import readingPlan from './data/readingPlan.json'
import { exportMonthPdf, exportMonthExcel, type ExportRow } from './lib/exportMonth'

type Lang = 'de' | 'fr' | 'en'

function App() {
  const [lang, setLang] = useState<Lang>('de')
  
  // Das echte aktuelle Jahr, aber nicht vor 2026 und nicht nach 2033
  const currentRealYear = new Date().getFullYear()
  const START_YEAR = 2026
  const YEARS_SHOWN = 8
  const [year, setYear] = useState(Math.min(Math.max(currentRealYear, START_YEAR), START_YEAR + YEARS_SHOWN - 1))
  
  // Zustand für den Export
  const [exportMonth, setExportMonth] = useState(new Date().getMonth())
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null)

  // Berechnung für "Heute"
  const today = new Date()
  const isCurrentYear = today.getFullYear() === year
  const startOfYear = new Date(year, 0, 0)
  const diff = today.getTime() - startOfYear.getTime()
  const oneDay = 1000 * 60 * 60 * 24
  const dayOfYear = Math.floor(diff / oneDay)

  // Datum formatieren
  const getDateForDay = (dayOfYear: number) => {
    const date = new Date(year, 0, dayOfYear)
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
      tag: 'Tag', datum: 'Datum', ot: 'Altes Testament', nt: 'Neues Testament', 
      title: 'Bibelleseplan', today: 'Heute', yearSelect: 'Jahr:', 
      exportLabel: 'Export:', monthLabel: 'Monat:', exportBusy: 'Wird erstellt …', 
      exportError: 'Der Export ist fehlgeschlagen.' 
    },
    fr: { 
      tag: 'Jour', datum: 'Date', ot: 'Ancien Testament', nt: 'Nouveau Testament', 
      title: 'Plan de lecture', today: "Aujourd'hui", yearSelect: 'Année:', 
      exportLabel: 'Export:', monthLabel: 'Mois:', exportBusy: 'Création …', 
      exportError: "L'export a échoué." 
    },
    en: { 
      tag: 'Day', datum: 'Date', ot: 'Old Testament', nt: 'New Testament', 
      title: 'Reading Plan', today: 'Today', yearSelect: 'Year:', 
      exportLabel: 'Export:', monthLabel: 'Month:', exportBusy: 'Creating …', 
      exportError: 'The export failed.' 
    }
  }

  const t = translations[lang]

  // Export-Logik
  const handleExport = async (type: 'pdf' | 'excel') => {
    setExporting(type)
    try {
      const monthName = getMonthName(exportMonth)
      
      // Wir filtern die Tage, die im ausgewählten Monat liegen
      const exportRows: ExportRow[] = []
      
      // Wir gehen jeden Tag des Jahres durch, um zu sehen, ob er im Monat liegt
      // (Das ist sicherer als nur die Plan-Tage zu nehmen, da der Plan Lücken hat)
      const daysInMonth = new Date(year, exportMonth + 1, 0).getDate()
      
      for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(year, exportMonth, d)
        // Berechne den Tag im Jahr (1-365/366)
        const startOfYear = new Date(year, 0, 0)
        const diff = date.getTime() - startOfYear.getTime()
        const dayInYear = Math.floor(diff / oneDay)
        
        // Finde den passenden Eintrag im Plan
        const planEntry = readingPlan.find(p => p.day === dayInYear)
        
        if (planEntry) {
          exportRows.push({
            dayLabel: String(planEntry.day),
            dateLabel: getDateForDay(planEntry.day),
            ot: planEntry.ot ? planEntry.ot[lang] : '—',
            nt: planEntry.nt ? planEntry.nt[lang] : '—',
            done: false // Wird später mit Supabase verknüpft
          })
        }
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
        <h1 style={{ margin: 0 }}>{t.title} {year}</h1>
        
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          {/* Jahres-Auswahl */}
          <div>
            <label style={{ marginRight: '5px', fontWeight: 'bold' }}>{t.yearSelect}</label>
            <select 
              value={year} 
              onChange={(e) => setYear(Number(e.target.value))}
              style={{ padding: '5px', fontSize: '16px', borderRadius: '4px', border: '1px solid #ccc' }}
            >
              {Array.from({ length: YEARS_SHOWN }, (_, i) => START_YEAR + i).map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          {/* Sprachauswahl */}
          <div style={{ display: 'flex', gap: '5px' }}>
            <button onClick={() => setLang('de')} style={{ padding: '5px 10px', fontWeight: lang === 'de' ? 'bold' : 'normal', cursor: 'pointer' }}>🇩🇪 DE</button>
            <button onClick={() => setLang('fr')} style={{ padding: '5px 10px', fontWeight: lang === 'fr' ? 'bold' : 'normal', cursor: 'pointer' }}>🇫🇷 FR</button>
            <button onClick={() => setLang('en')} style={{ padding: '5px 10px', fontWeight: lang === 'en' ? 'bold' : 'normal', cursor: 'pointer' }}>🇬🇧 EN</button>
          </div>
        </div>
      </div>

      {/* Export-Bereich */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '15px', padding: '10px', backgroundColor: '#f9f9f9', borderRadius: '6px', border: '1px solid #eee' }}>
        <label style={{ fontWeight: 'bold' }}>{t.monthLabel}</label>
        <select 
          value={exportMonth} 
          onChange={(e) => setExportMonth(Number(e.target.value))}
          style={{ padding: '5px', fontSize: '14px', borderRadius: '4px', border: '1px solid #ccc' }}
        >
          {Array.from({ length: 12 }, (_, m) => m).map(m => (
            <option key={m} value={m}>{getMonthName(m)}</option>
          ))}
        </select>

        <span style={{ fontWeight: 'bold', marginLeft: '10px' }}>{t.exportLabel}</span>
        <button 
          onClick={() => handleExport('pdf')} 
          disabled={exporting !== null}
          style={{ padding: '6px 12px', cursor: exporting ? 'wait' : 'pointer', backgroundColor: '#e74c3c', color: 'white', border: 'none', borderRadius: '4px' }}
        >
          {exporting === 'pdf' ? t.exportBusy : 'PDF'}
        </button>
        <button 
          onClick={() => handleExport('excel')} 
          disabled={exporting !== null}
          style={{ padding: '6px 12px', cursor: exporting ? 'wait' : 'pointer', backgroundColor: '#27ae60', color: 'white', border: 'none', borderRadius: '4px' }}
        >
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
            </tr>
          </thead>
          <tbody>
            {readingPlan.map((item) => {
              const isToday = isCurrentYear && item.day === dayOfYear
              
              return (
                <tr 
                  key={item.day} 
                  style={{ 
                    backgroundColor: isToday ? '#fff9c4' : 'transparent', 
                    fontWeight: isToday ? 'bold' : 'normal'
                  }}
                >
                  <td style={{ textAlign: 'center' }}>
                    {item.day}
                    {isToday && (
                      <span style={{ marginLeft: '5px', fontSize: '10px', backgroundColor: '#ff9800', color: 'white', padding: '2px 5px', borderRadius: '10px' }}>
                        {t.today}
                      </span>
                    )}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>{getDateForDay(item.day)}</td>
                  <td>{item.ot ? item.ot[lang] : '—'}</td>
                  <td>{item.nt ? item.nt[lang] : '—'}</td>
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