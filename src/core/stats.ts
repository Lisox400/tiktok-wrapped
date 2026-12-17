/**
 * Calcul des statistiques annuelles à partir d'un export parsé.
 * Toutes les fonctions sont pures ; les dates sont interprétées dans le
 * fuseau local du navigateur.
 */
import { localDayKey, localWeekday, localYear, nextDayKey } from './dates'
import { CATEGORIES, type CommentEvent, type ParsedExport, type Timestamp } from './types'
import { pickPersonality, type Personality } from './personality'

/** Écart maximal entre deux vidéos pour considérer qu'on regardait encore. */
export const SESSION_GAP_MS = 5 * 60 * 1000

export interface Ranked<T> {
  value: T
  count: number
}

export interface ViewStats {
  count: number
  /** Estimation : somme des écarts < 5 min entre vidéos consécutives. */
  estimatedMinutes: number
  byMonth: number[] // 12 entrées, janvier = 0
  byWeekday: number[] // 7 entrées, lundi = 0
  byHour: number[] // 24 entrées
  topMonth: Ranked<number>
  topWeekday: Ranked<number>
  topHour: Ranked<number>
  recordDay: Ranked<string> // "YYYY-MM-DD"
  activeDays: number
  /** Part des vidéos vues entre minuit et 5 h, en pourcentage (0-100). */
  nightOwlPct: number
  /** Part des vidéos vues entre 5 h et 9 h, en pourcentage (0-100). */
  earlyBirdPct: number
  longestStreak: { days: number; start: string; end: string }
}

export interface WrappedStats {
  year: number
  userName?: string
  views?: ViewStats
  likes?: {
    count: number
    first: { ts: Timestamp; link?: string }
    last: { ts: Timestamp; link?: string }
  }
  reposts?: { count: number }
  /** count : tous les favoris ; videos : vidéos enregistrées seulement. */
  favorites?: { count: number; videos: number }
  searches?: { count: number; top: Ranked<string>[] }
  shares?: { count: number; topMethod?: Ranked<string> }
  comments?: {
    count: number
    /** 3 commentaires mis en avant, avec le critère utilisé pour les choisir. */
    highlights: { text: string; ts: Timestamp; likes?: number }[]
    highlightsBy: 'likes' | 'recent'
  }
  dms?: {
    sent: number
    topContact?: Ranked<string>
    topTikTokContact?: Ranked<string>
  }
  following?: { count: number }
  personality: Personality
}

/** Années présentes dans les données, de la plus récente à la plus ancienne. */
export function availableYears(p: ParsedExport): number[] {
  const years = new Set<number>()
  for (const key of CATEGORIES) {
    for (const e of p[key]) years.add(localYear(e.ts))
  }
  return [...years].sort((a, b) => b - a)
}

function inYear<T extends { ts: Timestamp }>(list: readonly T[], year: number): T[] {
  return list.filter((e) => localYear(e.ts) === year)
}

/** Élément le plus fréquent ; à égalité, le premier rencontré l'emporte. */
function argmax(counts: readonly number[]): Ranked<number> {
  let best = 0
  for (let i = 1; i < counts.length; i++) if (counts[i] > counts[best]) best = i
  return { value: best, count: counts[best] ?? 0 }
}

function topOf(map: Map<string, number>): Ranked<string> | undefined {
  let best: Ranked<string> | undefined
  for (const [value, count] of map) if (!best || count > best.count) best = { value, count }
  return best
}

export function computeViewStats(timestamps: readonly Timestamp[]): ViewStats | undefined {
  if (timestamps.length === 0) return undefined
  const ts = [...timestamps].sort((a, b) => a - b)

  const byMonth = new Array<number>(12).fill(0)
  const byWeekday = new Array<number>(7).fill(0)
  const byHour = new Array<number>(24).fill(0)
  const byDay = new Map<string, number>()
  let watchedMs = 0
  let night = 0
  let early = 0

  for (let i = 0; i < ts.length; i++) {
    const d = new Date(ts[i])
    const h = d.getHours()
    byMonth[d.getMonth()]++
    byWeekday[localWeekday(ts[i])]++
    byHour[h]++
    if (h < 5) night++
    else if (h < 9) early++
    const key = localDayKey(ts[i])
    byDay.set(key, (byDay.get(key) ?? 0) + 1)
    if (i > 0) {
      const gap = ts[i] - ts[i - 1]
      if (gap < SESSION_GAP_MS) watchedMs += gap
    }
  }

  return {
    count: ts.length,
    estimatedMinutes: Math.round(watchedMs / 60000),
    byMonth,
    byWeekday,
    byHour,
    topMonth: argmax(byMonth),
    topWeekday: argmax(byWeekday),
    topHour: argmax(byHour),
    recordDay: topOf(byDay)!,
    activeDays: byDay.size,
    nightOwlPct: (night / ts.length) * 100,
    earlyBirdPct: (early / ts.length) * 100,
    longestStreak: longestStreak([...byDay.keys()]),
  }
}

/** Plus longue suite de jours consécutifs (clés "YYYY-MM-DD"). */
export function longestStreak(dayKeys: readonly string[]): {
  days: number
  start: string
  end: string
} {
  const days = [...new Set(dayKeys)].sort()
  if (days.length === 0) return { days: 0, start: '', end: '' }
  let best = { days: 1, start: days[0], end: days[0] }
  let curStart = days[0]
  let curLen = 1
  for (let i = 1; i < days.length; i++) {
    if (nextDayKey(days[i - 1]) === days[i]) {
      curLen++
    } else {
      curStart = days[i]
      curLen = 1
    }
    if (curLen > best.days) best = { days: curLen, start: curStart, end: days[i] }
  }
  return best
}

/** Normalise une recherche : minuscules, sans accents, espaces compactés. */
export function normalizeSearch(term: string): string {
  return term
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[#@]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function topSearches(terms: readonly string[], n = 5): Ranked<string>[] {
  // Regroupe par forme normalisée, affiche la variante la plus tapée.
  const groups = new Map<string, { count: number; variants: Map<string, number> }>()
  for (const raw of terms) {
    const key = normalizeSearch(raw)
    if (!key) continue
    const display = raw.trim().replace(/\s+/g, ' ').toLowerCase()
    const g = groups.get(key) ?? { count: 0, variants: new Map() }
    g.count++
    g.variants.set(display, (g.variants.get(display) ?? 0) + 1)
    groups.set(key, g)
  }
  return [...groups.values()]
    .map((g) => ({ value: topOf(g.variants)!.value, count: g.count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
    .slice(0, n)
}

const TIKTOK_LINK = /(?:^|[\s/.])(?:vm\.|vt\.|www\.|m\.)?tiktok(?:v)?\.com\//i

export function computeDmStats(p: ParsedExport, year: number): WrappedStats['dms'] {
  const dms = inYear(p.dms, year)
  if (dms.length === 0) return undefined
  const me = p.userName?.toLowerCase()

  // Un message est "envoyé" si son auteur est l'utilisateur. Sans pseudo connu,
  // on considère envoyé tout message dont l'auteur n'est pas l'interlocuteur.
  const isMine = (m: (typeof dms)[number]): boolean => {
    const from = m.from?.toLowerCase()
    if (!from) return false
    if (me) return from === me
    return m.contact !== undefined && from !== m.contact.toLowerCase()
  }

  const msgs = new Map<string, number>()
  const tiktoks = new Map<string, number>()
  let sent = 0
  for (const m of dms) {
    if (!isMine(m)) continue
    sent++
    if (!m.contact) continue
    msgs.set(m.contact, (msgs.get(m.contact) ?? 0) + 1)
    if (m.content && TIKTOK_LINK.test(m.content)) {
      tiktoks.set(m.contact, (tiktoks.get(m.contact) ?? 0) + 1)
    }
  }
  return { sent, topContact: topOf(msgs), topTikTokContact: topOf(tiktoks) }
}

/**
 * Choisit 3 commentaires à mettre en avant : les plus likés si l'export donne
 * les likes par commentaire, sinon les 3 plus récents.
 */
export function commentHighlights(comments: readonly CommentEvent[]): {
  highlights: { text: string; ts: Timestamp; likes?: number }[]
  highlightsBy: 'likes' | 'recent'
} {
  const withText = comments.filter((c): c is CommentEvent & { text: string } => !!c.text?.trim())
  const liked = withText.filter((c) => c.likes !== undefined)
  if (liked.length > 0) {
    const top = [...liked].sort((a, b) => b.likes! - a.likes! || b.ts - a.ts).slice(0, 3)
    return {
      highlights: top.map(({ text, ts, likes }) => ({ text, ts, likes })),
      highlightsBy: 'likes',
    }
  }
  const recent = [...withText].sort((a, b) => b.ts - a.ts).slice(0, 3)
  return { highlights: recent.map(({ text, ts }) => ({ text, ts })), highlightsBy: 'recent' }
}

/** Statistiques complètes pour une année. Les sections absentes sont `undefined`. */
export function computeStats(p: ParsedExport, year: number): WrappedStats {
  const views = computeViewStats(inYear(p.views, year).map((v) => v.ts))

  const likesY = inYear(p.likes, year)
  const likes = likesY.length
    ? { count: likesY.length, first: likesY[0], last: likesY[likesY.length - 1] }
    : undefined

  const repostY = inYear(p.reposts, year)
  const favY = inYear(p.favorites, year)
  const searchY = inYear(p.searches, year)
  const shareY = inYear(p.shares, year)
  const commentY = inYear(p.comments, year)
  const followY = inYear(p.following, year)

  const methods = new Map<string, number>()
  for (const s of shareY) {
    if (s.method) methods.set(s.method, (methods.get(s.method) ?? 0) + 1)
  }

  const stats: Omit<WrappedStats, 'personality'> = {
    year,
    userName: p.userName,
    views,
    likes,
    reposts: repostY.length ? { count: repostY.length } : undefined,
    favorites: favY.length
      ? { count: favY.length, videos: favY.filter((f) => f.kind === 'video').length }
      : undefined,
    searches: searchY.length
      ? { count: searchY.length, top: topSearches(searchY.map((s) => s.term)) }
      : undefined,
    shares: shareY.length ? { count: shareY.length, topMethod: topOf(methods) } : undefined,
    comments: commentY.length
      ? { count: commentY.length, ...commentHighlights(commentY) }
      : undefined,
    dms: computeDmStats(p, year),
    following: followY.length ? { count: followY.length } : undefined,
  }
  return { ...stats, personality: pickPersonality(stats) }
}
