/**
 * Formes de collage façon Riso : aplats d'encre superposés en multiply,
 * trames de points, demi-lunes, soleils, gribouillis.
 * Purement décoratives : aria-hidden.
 */
import { useId, type CSSProperties } from 'react'

export type ShapeType =
  | 'circle'
  | 'arch'
  | 'blob'
  | 'sun'
  | 'halftone'
  | 'stripes'
  | 'squiggle'
  | 'zigzag'
  | 'ring'
  | 'star'

export interface ShapeDef {
  t: ShapeType
  /** Encre : 'a' ou 'b' du thème courant. */
  c: 'a' | 'b'
  /** Centre, en % de la largeur / hauteur du cadre. */
  x: number
  y: number
  /** Taille, en % de la largeur du cadre. */
  s: number
  /** Rotation initiale (deg). */
  r?: number
  /** Rang dans la cascade d'entrée. */
  i?: number
  /** Dérive lente en boucle. */
  drift?: 'spin' | 'float' | 'sway'
}

function sunPath(points: number, inner: number): string {
  const pts: string[] = []
  for (let k = 0; k < points * 2; k++) {
    const rad = k % 2 === 0 ? 50 : inner
    const a = (Math.PI * k) / points - Math.PI / 2
    pts.push(`${(50 + rad * Math.cos(a)).toFixed(2)},${(50 + rad * Math.sin(a)).toFixed(2)}`)
  }
  return `M${pts.join('L')}Z`
}

const SUN = sunPath(14, 38)
const STAR = sunPath(5, 21)
const BLOB =
  'M50 4c14 0 30 6 38 19s9 29 4 42-16 25-31 30-31 2-43-7S0 63 2 48 12 18 24 10 36 4 50 4z'

function ShapeSvg({ t, ink }: { t: ShapeType; ink: string }) {
  const uid = useId().replace(/:/g, '')
  const fill: CSSProperties = { fill: ink }
  const stroke: CSSProperties = { stroke: ink, fill: 'none' }
  switch (t) {
    case 'circle':
      return <circle cx="50" cy="50" r="50" style={fill} />
    case 'arch':
      return <path d="M0 100A50 50 0 0 1 100 100Z" style={fill} />
    case 'blob':
      return <path d={BLOB} style={fill} />
    case 'sun':
      return <path d={SUN} style={fill} />
    case 'star':
      return <path d={STAR} style={fill} />
    case 'ring':
      return <circle cx="50" cy="50" r="40" strokeWidth="14" style={stroke} />
    case 'halftone':
      return (
        <>
          <defs>
            <pattern id={`d${uid}`} width="7" height="7" patternUnits="userSpaceOnUse">
              <circle cx="3.5" cy="3.5" r="2.1" style={fill} />
            </pattern>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#d${uid})`} />
        </>
      )
    case 'stripes':
      return (
        <>
          <defs>
            <pattern
              id={`s${uid}`}
              width="10"
              height="10"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(35)"
            >
              <rect width="5" height="10" style={fill} />
            </pattern>
          </defs>
          <rect x="0" y="20" width="100" height="60" rx="30" fill={`url(#s${uid})`} />
        </>
      )
    case 'squiggle':
      return (
        <path
          d="M4 60c10-30 20-30 30 0s20 30 30 0 20-30 30 0"
          strokeWidth="9"
          strokeLinecap="round"
          style={stroke}
        />
      )
    case 'zigzag':
      return (
        <path
          d="M4 64 20 36l16 28 16-28 16 28 16-28 12 22"
          strokeWidth="8"
          strokeLinejoin="round"
          strokeLinecap="round"
          style={stroke}
        />
      )
  }
}

export function Shapes({ shapes, animate }: { shapes: readonly ShapeDef[]; animate: boolean }) {
  return (
    <div className={`shapes${animate ? ' animate' : ''}`} aria-hidden="true">
      {shapes.map((sh, k) => (
        <div
          key={k}
          className={`shape shape--${sh.drift ?? 'none'}`}
          style={
            {
              left: `${sh.x}%`,
              top: `${sh.y}%`,
              width: `${sh.s}%`,
              '--r': `${sh.r ?? 0}deg`,
              '--i': sh.i ?? k,
            } as CSSProperties
          }
        >
          <svg viewBox="0 0 100 100" className="shape__svg" overflow="visible">
            <ShapeSvg t={sh.t} ink={sh.c === 'a' ? 'var(--a)' : 'var(--b)'} />
          </svg>
        </div>
      ))}
    </div>
  )
}
