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

  // iOS: kompakter Hinweis (kein beforeinstallprompt)
  if (isIOS) {
    return (
      <button
        className="lang-btn"
        title={lang === 'de' ? 'Zum Home-Bildschirm: Teilen → Zum Home-Bildschirm' : lang === 'fr' ? "Écran d'accueil : Partager → Sur l'écran d'accueil" : 'Add to Home Screen: Share → Add to Home Screen'}
        onClick={() => alert(
          lang === 'de'
            ? 'Tippe auf das Teilen-Symbol und dann auf „Zum Home-Bildschirm".'
            : lang === 'fr'
              ? "Appuyez sur Partager puis « Sur l'écran d'accueil »."
              : 'Tap Share, then "Add to Home Screen".'
        )}
        style={{ cursor: 'pointer' }}
      >
        📲
      </button>
    )
  }

  if (!show) return null

  return (
    <button
      onClick={install}
      className="lang-btn"
      title={lang === 'de' ? 'App installieren' : lang === 'fr' ? "Installer l'app" : 'Install app'}
      style={{ cursor: 'pointer' }}
    >
      📲 {lang === 'de' ? 'App' : lang === 'fr' ? 'App' : 'App'}
    </button>
  )
}