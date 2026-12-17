import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from './usePrefersReducedMotion'

/**
 * Compteur qui défile de 0 à `target` (easing expo-out).
 * Affiche directement la valeur finale si l'écran n'est pas actif ou si
 * l'utilisateur préfère réduire les mouvements.
 */
export function useCountUp(target: number, active: boolean, duration = 1600, delay = 250): number {
  const reduced = usePrefersReducedMotion()
  const [value, setValue] = useState(0)
  const animate = active && !reduced

  useEffect(() => {
    if (!animate) return
    let raf = 0
    let start = 0
    const tick = (now: number) => {
      if (!start) start = now + delay
      const t = Math.min(1, Math.max(0, (now - start) / duration))
      setValue(target * (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, animate, duration, delay])

  return animate ? value : target
}
