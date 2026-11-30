import { useState, useEffect } from 'react'
import readingPlan from './data/readingPlan.json'

function App() {
  const [lang, setLang] = useState<'de' | 'fr' | 'en'>('de')
  
  // Aktuelles Jahr ermitteln (oder 2027 als Startwert)
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(currentYear)

  // Berechnen, der wievielte Tag des Jahres heute ist (1-365/366)
  const today = new Date()
  const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0)
  const daysInYear = isLeapYear ? 366 : 365
  
  // Nur wenn wir im ausgewählten Jahr sind, markieren wir "Heute"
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

  // Übersetzungen
  const translations = {
    de: { tag: 'Tag', datum: 'Datum', ot: 'Altes Testament', nt: 'Neues Testament', title: 'Bibelleseplan', today: 'Heute', yearSelect: 'Jahr:' },
    fr: { tag: 'Jour', datum: 'Date', ot: 'Ancien Testament', nt: 'Nouveau Testament', title: 'Plan de lecture', today: "Aujourd'hui", yearSelect: 'Année:' },
    en: { tag: 'Day', datum: 'Date', ot: 'Old Testament', nt: 'New Testament', title: 'Reading Plan', today: 'Today', yearSelect: 'Year:' }
  }

  const t = translations[lang]

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '900px', margin: '0 auto' }}>
      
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
              {[2025, 2026, 2027, 2028, 2029, 2030].map(y => (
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

      {/* Tabelle */}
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
            // Falls wir im Schaltjahr sind und Tag 366 erreicht ist, aber der Plan nur 365 Tage hat, überspringen wir Tag 366
            if (item.day > 365 && !isLeapYear) return null; 

            return (
              <tr 
                key={item.day} 
                style={{ 
                  backgroundColor: isToday ? '#fff9c4' : 'transparent', // Gelber Hintergrund für heute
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
  )
}

export default App