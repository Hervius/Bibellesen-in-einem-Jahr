import { useEffect, useState } from 'react'

export function InstallPWA({ lang }: { lang: 'de' | 'fr' | 'en' }) {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [show, setShow] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [showIOSGuide, setShowIOSGuide] = useState(false)

  useEffect(() => {
    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent)
    setIsIOS(isIOSDevice)

    const handler = (e: any) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setShow(true)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const install = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') setShow(false)
    setDeferredPrompt(null)
  }

  const labels = {
    de: {
      btn: '📲 App',
      title: 'App auf dem iPhone installieren',
      step1: 'Tippe unten in Safari auf das Teilen-Symbol (Quadrat mit Pfeil nach oben).',
      step2: 'Scrolle in der Liste nach unten und tippe auf „Zum Home-Bildschirm".',
      step3: 'Lass den Schalter „Als Web-App öffnen" AN und tippe auf „Hinzufügen".',
      note: 'Wichtig: Das funktioniert nur in Safari – nicht in Chrome oder Firefox.',
      close: 'Verstanden',
    },
    fr: {
      btn: '📲 App',
      title: "Installer l'app sur iPhone",
      step1: 'Appuyez sur Partager en bas de Safari (carré avec flèche vers le haut).',
      step2: 'Faites défiler et appuyez sur « Sur l\'écran d\'accueil ».',
      step3: 'Laissez « Ouvrir comme app web » activé, puis appuyez sur « Ajouter ».',
      note: 'Important : cela ne fonctionne que dans Safari – pas dans Chrome ou Firefox.',
      close: 'Compris',
    },
    en: {
      btn: '📲 App',
      title: 'Install app on iPhone',
      step1: 'Tap the Share icon at the bottom of Safari (square with arrow up).',
      step2: 'Scroll down and tap "Add to Home Screen".',
      step3: 'Keep "Open as Web App" enabled, then tap "Add".',
      note: 'Important: this only works in Safari – not in Chrome or Firefox.',
      close: 'Got it',
    },
  }[lang]

  // iOS: Button öffnet die Anleitung
  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="lang-btn"
          title={labels.title}
          style={{ cursor: 'pointer' }}
        >
          {labels.btn}
        </button>

        {showIOSGuide && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              padding: 16,
            }}
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              style={{
                background: 'var(--card-bg)',
                color: 'var(--text)',
                borderRadius: 12,
                padding: 20,
                maxWidth: 420,
                width: '100%',
                boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
                border: '1px solid var(--border)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 style={{ margin: '0 0 12px 0', fontSize: 18 }}>{labels.title}</h3>

              <ol style={{ paddingLeft: 20, margin: '0 0 12px 0', fontSize: 14, lineHeight: 1.6 }}>
                <li>{labels.step1}</li>
                <li>{labels.step2}</li>
                <li>{labels.step3}</li>
              </ol>

              <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 16px 0' }}>
                {labels.note}
              </p>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  style={{
                    background: 'var(--primary)',
                    color: 'white',
                    border: 'none',
                    borderRadius: 8,
                    padding: '8px 16px',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  {labels.close}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    )
  }

  // Android / Desktop: normaler Install-Button
  if (!show) return null

  return (
    <button
      onClick={install}
      className="lang-btn"
      title={labels.title}
      style={{ cursor: 'pointer' }}
    >
      {labels.btn}
    </button>
  )
}