import { useEffect, useState } from 'react'

export function InstallPWA({ lang }: { lang: 'de' | 'fr' | 'en' }) {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [show, setShow] = useState(false)
  const [isIOS, setIsIOS] = useState(false)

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

  // iOS: Hinweis anzeigen (beforeinstallprompt existiert nicht)
  if (isIOS) {
    return (
      <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', marginTop: 8 }}>
        {lang === 'de'
          ? '📲 Zum Home-Bildschirm: Teilen-Symbol → „Zum Home-Bildschirm"'
          : lang === 'fr'
            ? "📲 Ajouter à l'écran d'accueil : Partager → « Sur l'écran d'accueil »"
            : '📲 Add to Home Screen: Share → "Add to Home Screen"'}
      </div>
    )
  }

  if (!show) return null

  return (
    <button
      onClick={install}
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
      📲 {lang === 'de' ? 'App installieren' : lang === 'fr' ? "Installer l'app" : 'Install app'}
    </button>
  )
}