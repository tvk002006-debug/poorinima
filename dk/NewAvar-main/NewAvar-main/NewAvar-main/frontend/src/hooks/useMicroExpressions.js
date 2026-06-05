import { useState, useEffect, useRef, useCallback } from 'react'

export default function useMicroExpressions() {
  const [params, setParams] = useState({
    breathingOffset: 0,
    eyeDriftX: 0,
    eyeDriftY: 0,
    headSwayX: 0,
    headTilt: 0,
  })
  const rafRef = useRef(null)
  const seedRef = useRef(Math.random() * 100)
  const lastSeedChangeRef = useRef(0)

  const update = useCallback(() => {
    const time = Date.now() / 1000
    const seed = seedRef.current

    const breathing = Math.sin(time * 0.7) * 0.008
    const eyeX = Math.sin(time * 0.3 + seed) * 2
    const eyeY = Math.cos(time * 0.4 + seed) * 1.5
    const swayX = Math.sin(time * 0.15) * 0.5
    const tilt = Math.sin(time * 0.2) * 0.3

    if (Date.now() - lastSeedChangeRef.current > (2000 + Math.random() * 3000)) {
      seedRef.current = Math.random() * 100
      lastSeedChangeRef.current = Date.now()
    }

    setParams({
      breathingOffset: breathing,
      eyeDriftX: eyeX,
      eyeDriftY: eyeY,
      headSwayX: swayX,
      headTilt: tilt,
    })
    rafRef.current = requestAnimationFrame(update)
  }, [])

  useEffect(() => {
    rafRef.current = requestAnimationFrame(update)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [update])

  return params
}
