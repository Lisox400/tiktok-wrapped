import type { Timestamp } from './types'

const TIKTOK_DATE = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/

/**
 * Convertit une date d'export TikTok ("YYYY-MM-DD HH:MM:SS", exprimée en UTC)
 * en timestamp. Accepte aussi l'ISO 8601 avec fuseau explicite.
 * Retourne `undefined` si la valeur est illisible.
 */
export function parseTikTokDate(value: unknown): Timestamp | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    // Certains champs sont en secondes epoch.
    return value < 1e12 ? value * 1000 : value
  }
  if (typeof value !== 'string') return undefined
  const s = value.trim()
  const m = TIKTOK_DATE.exec(s)
  if (m) {
    const rest = s.slice(m[0].length)
    // Fuseau explicite (Z, +02:00…) : on laisse Date s'en charger.
    if (/^(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/i.test(rest)) {
      const t = Date.parse(s.replace(' ', 'T'))
      return Number.isNaN(t) ? undefined : t
    }
    const [, y, mo, d, h, mi, se] = m
    const t = Date.UTC(+y, +mo - 1, +d, +h, +mi, se ? +se : 0)
    return Number.isNaN(t) ? undefined : t
  }
  return undefined
}

/** Clé de jour local "YYYY-MM-DD" (fuseau du navigateur). */
export function localDayKey(ts: Timestamp): string {
  const d = new Date(ts)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Clé du jour local suivant, robuste aux changements d'heure. */
export function nextDayKey(key: string): string {
  const [y, m, d] = key.split('-').map(Number)
  const next = new Date(y, m - 1, d + 1, 12)
  return localDayKey(next.getTime())
}

/** Jour de la semaine local, lundi = 0 … dimanche = 6. */
export function localWeekday(ts: Timestamp): number {
  return (new Date(ts).getDay() + 6) % 7
}

export function localYear(ts: Timestamp): number {
  return new Date(ts).getFullYear()
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}
