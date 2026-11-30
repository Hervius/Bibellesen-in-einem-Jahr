import { useState } from 'react'
import readingPlan from './data/readingPlan.json'

function App() {
  // Standardsprache ist Deutsch ('de')
  const [lang, setLang] = useState<'de' | 'fr' | 'en'>('de')
  const year = 2027

  // Datum formatieren (Sprache anpassen)
  const getDateForDay = (dayOfYear: number) => {
    const date = new Date(year, 0, dayOfYear)
    // Wenn Französisch oder Englisch gewählt ist, passe die Datumsformatierung an
    const locale = lang === 'fr' ? 'fr-FR' : lang === 'en' ? 'en-US' : 'de-DE'
    const weekday = date.toLocaleDateString(locale, { weekday: 'short' })
    const dayMonth = date.toLocaleDateString(locale, { day: '2-digit', month: 'short' })
    return `${weekday}, ${dayMonth}`
  }

  // Wörterbuch für die Tabellenüberschriften
  const translations = {
    de: { tag: 'Tag', datum: 'Datum', ot: 'Altes Testament', nt: 'Neues Testament', title: 'Bibelleseplan' },
    fr: { tag: 'Jour', datum: 'Date', ot: 'Ancien Testament', nt: 'Nouveau Testament', title: 'Plan de lecture' },
    en: { tag: 'Day', datum: 'Date', ot: 'Old Testament', nt: 'New Testament', title: 'Reading Plan' }
  }

  const t = translations[lang]

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '900px', margin: '0 auto' }}>
      
      {/* Header-Bereich mit Titel und Sprachumschalter */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1 style={{ margin: 0 }}>{t.title} {year}</h1>
        
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            onClick={() => setLang('de')} 
            style={{ padding: '5px 10px', fontWeight: lang === 'de' ? 'bold' : 'normal', cursor: 'pointer' }}>
            🇩🇪 DE
          </button>
          <button 
            onClick={() => setLang('fr')} 
            style={{ padding: '5px 10px', fontWeight: lang === 'fr' ? 'bold' : 'normal', cursor: 'pointer' }}>
            🇫🇷 FR
          </button>
          <button 
            onClick={() => setLang('en')} 
            style={{ padding: '5px 10px', fontWeight: lang === 'en' ? 'bold' : 'normal', cursor: 'pointer' }}>
            🇬🇧 EN
          </button>
        </div>
      </div>

      <table border={1} cellPadding={8} style={{ borderCollapse: 'collapse', width: '100%', textAlign: 'left' }}>
        <thead style={{ backgroundColor: '#f0f0f0' }}>
          <tr>
            <th style={{ width: '50px', textAlign: 'center' }}>{t.tag}</th>
            <th style={{ width: '100px' }}>{t.datum}</th>
            <th>{t.ot}</th>
            <th>{t.nt}</th>
          </tr>
        </thead>
        <tbody>
          {readingPlan.map((item) => (
            <tr key={item.day}>
              <td style={{ textAlign: 'center' }}>{item.day}</td>
              <td style={{ whiteSpace: 'nowrap' }}>{getDateForDay(item.day)}</td>
              <td>{item.ot ? item.ot[lang] : '—'}</td>
              <td>{item.nt ? item.nt[lang] : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default App