import { useEffect } from 'react'
import { registerSW } from 'virtual:pwa-register'

export function UpdatePrompt() {
  useEffect(() => {
    const updateSW = registerSW({
      onNeedRefresh() {
        if (confirm('Neue Version verfügbar! Jetzt aktualisieren?')) {
          updateSW(true)
        }
      },
      onOfflineReady() {
        console.log('App ist jetzt offline-fähig')
      },
    })
  }, [])

  return null
}