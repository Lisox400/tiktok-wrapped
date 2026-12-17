/** Briques visuelles des écrans du Wrapped. */
import type { CSSProperties, ReactNode } from 'react'
import { fmtInt, MONTHS } from './format'
import { useCountUp } from './useCountUp'

const at = (i: number): CSSProperties => ({ '--i': i }) as CSSProperties

export function Kicker({ n, children }: { n: number; children: ReactNode }) {
  return (
    <p className="kicker rise" style={at(0)}>
      <span className="kicker__n num">N°{String(n).padStart(2, '0')}</span>
      <span>{children}</span>
    </p>
  )
}

/** Gros chiffre qui défile, avec défaut de calage. */
export function BigNum({
  value,
  active,
  i = 1,
  decimals = 0,
  suffix = '',
  className = '',
}: {
  value: number
  active: boolean
  i?: number
  decimals?: number
  suffix?: string
  className?: string
}) {
  const v = useCountUp(value, active)
  const text =
    (decimals
      ? v.toLocaleString('fr-FR', {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : fmtInt(v)) + suffix
  const final =
    (decimals
      ? value.toLocaleString('fr-FR', {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : fmtInt(value)) + suffix
  // Ajuste la taille au nombre de caractères pour que ça tienne sur une ligne.
  const len = final.length
  const size = len <= 3 ? 'xl' : len <= 6 ? 'l' : len <= 9 ? 'm' : 's'
  return (
    <p className={`bignum bignum--${size} display num rise ${className}`} style={at(i)}>
      <span className="misprint" data-text={text} aria-hidden="true">
        {text}
      </span>
      <span className="sr-only">{final}</span>
    </p>
  )
}

export function Line({
  i,
  children,
  className = '',
}: {
  i: number
  children: ReactNode
  className?: string
}) {
  return (
    <p className={`line rise ${className}`} style={at(i)}>
      {children}
    </p>
  )
}

export function Big({
  i,
  children,
  className = '',
}: {
  i: number
  children: string
  className?: string
}) {
  return (
    <p className={`bigword display rise ${className}`} style={at(i)}>
      <span className="misprint" data-text={children}>
        {children}
      </span>
    </p>
  )
}

/** Histogramme des 12 mois, le mois record imprimé en double encre. */
export function MonthBars({ data, top }: { data: number[]; top: number }) {
  const max = Math.max(...data, 1)
  return (
    <div className="bars rise" style={at(3)} aria-hidden="true">
      {data.map((v, m) => (
        <div key={m} className={`bars__col${m === top ? ' is-top' : ''}`}>
          <div
            className="bars__bar"
            style={{ height: `${Math.max(3, (v / max) * 100)}%`, ...at(m) }}
          />
          <span className="bars__label">{MONTHS[m][0].toUpperCase()}</span>
        </div>
      ))}
    </div>
  )
}

/** Horloge de 24 h en rayons, l'heure de pointe mise en avant. */
export function HourClock({ data, top }: { data: number[]; top: number }) {
  const max = Math.max(...data, 1)
  return (
    <svg className="clock rise" style={at(4)} viewBox="-60 -60 120 120" aria-hidden="true">
      <circle r="17" className="clock__core" />
      {data.map((v, h) => {
        const a = (h / 24) * Math.PI * 2 - Math.PI / 2
        const r0 = 21
        const r1 = r0 + 4 + (v / max) * 32
        return (
          <line
            key={h}
            className={`clock__ray${h === top ? ' is-top' : ''}`}
            x1={Math.cos(a) * r0}
            y1={Math.sin(a) * r0}
            x2={Math.cos(a) * r1}
            y2={Math.sin(a) * r1}
            style={at(h)}
          />
        )
      })}
      {[0, 6, 12, 18].map((h) => {
        const a = (h / 24) * Math.PI * 2 - Math.PI / 2
        return (
          <text key={h} x={Math.cos(a) * 9.5} y={Math.sin(a) * 9.5 + 2.2} className="clock__label">
            {h}
          </text>
        )
      })}
    </svg>
  )
}

/** Nombre qui défile, pour un chiffre glissé dans une phrase. */
export function CountText({ value, active }: { value: number; active: boolean }) {
  return <>{fmtInt(useCountUp(value, active))}</>
}
