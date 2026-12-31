import { useEffect, useState } from 'react'

interface SplashScreenProps {
  duration?: number // Millisekunden, Standard 2000 (2 Sekunden)
}

export function SplashScreen({ duration = 2000 }: SplashScreenProps) {
  const [visible, setVisible] = useState(true)
  const [fading, setFading] = useState(false)

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), duration)
    const hideTimer = setTimeout(() => setVisible(false), duration + 300)

    return () => {
      clearTimeout(fadeTimer)
      clearTimeout(hideTimer)
    }
  }, [duration])

  if (!visible) return null

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        opacity: fading ? 0 : 1,
        transition: 'opacity 0.3s ease',
        pointerEvents: fading ? 'none' : 'auto',
      }}
    >
      {/* Logo + Name mittig */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
        <img
          src="/splash.png"
          alt="Bibleplan"
          style={{ width: 120, height: 120, objectFit: 'contain' }}
        />
        <div style={{ fontSize: 22, fontWeight: 700, color: '#1f2937' }}>
          Bibleplan
        </div>
      </div>

      {/* Unten: "from MMpoka" */}
      <div
        style={{
          position: 'absolute',
          bottom: 40,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 2,
        }}
      >
        <div style={{ fontSize: 13, color: '#6b7280' }}>from</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#f5a623' }}>
          MMpoka
        </div>
      </div>
    </div>
  )
}