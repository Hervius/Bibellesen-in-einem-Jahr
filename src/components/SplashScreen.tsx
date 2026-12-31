import { useEffect, useState } from 'react'

interface SplashScreenProps {
  duration?: number
}

export function SplashScreen({ duration = 2000 }: SplashScreenProps) {
  const [visible, setVisible] = useState(true)
  const [fading, setFading] = useState(false)

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), duration)
    const hideTimer = setTimeout(() => setVisible(false), duration + 400)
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
        background: 'var(--bg)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        opacity: fading ? 0 : 1,
        transition: 'opacity 0.4s ease',
        pointerEvents: fading ? 'none' : 'auto',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
        <img
          src="/splash.png"
          alt="Bibleplan"
          style={{ width: 128, height: 128, objectFit: 'contain' }}
        />
        <div
          style={{
            fontFamily: 'Lora, Georgia, serif',
            fontSize: 28,
            fontWeight: 600,
            color: 'var(--text)',
            letterSpacing: '-0.01em',
          }}
        >
          Bibleplan
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 48,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 2,
        }}
      >
        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>from</div>
        <div
          style={{
            fontFamily: 'Lora, Georgia, serif',
            fontSize: 20,
            fontWeight: 600,
            color: 'var(--primary)',
          }}
        >
          MMpoka
        </div>
      </div>
    </div>
  )
}