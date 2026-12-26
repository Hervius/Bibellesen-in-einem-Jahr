import { useEffect, useRef } from 'react'
import { registerSW } from 'virtual:pwa-register'

export function UpdatePrompt() {
  const updateSWRef = useRef<((reload?: boolean) => Promise<void>) | null>(null)

  useEffect(() => {
    let needRefresh = false

    // Service Worker registrieren
    const updateSW = registerSW({
      onNeedRefresh() {
        needRefresh = true
        updateSWRef.current = updateSW

        // Im Hintergrund: sofort aktualisieren (kein Datenverlust-Risiko)
        if (document.visibilityState === 'hidden') {
          updateSW(true)
        }
        // Im Vordergrund: Hinweis anzeigen
        else {
          if (confirm('Neue Version verfügbar! Jetzt aktualisieren?')) {
            updateSW(true)
          }
        }
      },
      onOfflineReady() {
        console.log('App ist jetzt offline-fähig')
      },
    })

    // Wenn der Tab wieder sichtbar wird und ein Update wartet → Hinweis
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && needRefresh) {
        needRefresh = false
        if (confirm('Neue Version verfügbar! Jetzt aktualisieren?')) {
          updateSWRef.current?.(true)
        }
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  return null
}