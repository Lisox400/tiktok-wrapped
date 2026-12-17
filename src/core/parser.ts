/**
 * Parseur robuste de l'export JSON TikTok ("Toutes les données").
 *
 * La structure de l'export change selon les années ("Activity" / "Your Activity",
 * "Video Browsing History" / "Watch History", "Date" / "date"…). Plutôt que de
 * coder en dur un format, on parcourt tout le JSON récursivement, on repère les
 * tableaux d'objets qui contiennent un champ date, et on les classe selon le
 * chemin de clés qui y mène.
 */
import { parseTikTokDate } from './dates'
import { CATEGORIES, type Category, type FavoriteEvent, type ParsedExport } from './types'

type Json = null | boolean | number | string | Json[] | { [key: string]: Json }
type JsonObject = { [key: string]: Json }

/** Résultat de la classification d'un chemin : catégorie, ou null pour ignorer. */
type Classification = Category | 'followers' | null

/**
 * Règles de classification, testées dans l'ordre sur chaque segment du chemin
 * (en minuscules). L'ordre compte :
 *  - les DMs passent en premier, car leurs clés contiennent des pseudos
 *    arbitraires ("Chat History with likeuse:") qui ne doivent rien déclencher ;
 *  - "live" est exclu ensuite (historique des lives ≠ vidéos vues) ;
 *  - "like" passe avant "favorite", car la liste des likes s'appelle
 *    historiquement "ItemFavoriteList".
 */
export function classifyPath(path: readonly string[]): Classification {
  const segs = path.map((s) => s.toLowerCase())
  const has = (re: RegExp) => segs.some((s) => re.test(s))

  if (has(/chat|direct message|^messages?$/)) return 'dms'
  if (has(/\blive\b/)) return null
  if (has(/repost/)) return 'reposts'
  if (has(/watch|brows/)) return 'views'
  if (has(/search/)) return 'searches'
  if (has(/share/)) return 'shares'
  if (has(/comment/)) return 'comments'
  if (has(/like/)) return 'likes'
  if (has(/favou?rite/)) return 'favorites'
  if (has(/following/)) return 'following'
  if (has(/follower|fans/)) return 'followers'
  return null
}

/** Lit un champ sans tenir compte de la casse ni des espaces/underscores. */
function field(obj: JsonObject, ...names: string[]): string | undefined {
  const wanted = new Set(names.map(norm))
  for (const [k, v] of Object.entries(obj)) {
    if (wanted.has(norm(k)) && v != null && v !== '') {
      return typeof v === 'string' ? v : String(v)
    }
  }
  return undefined
}

function norm(key: string): string {
  return key.toLowerCase().replace(/[\s_-]/g, '')
}

/** "1 234", "12", 12 → nombre ; toute autre valeur → undefined. */
function toCount(v: string | undefined): number | undefined {
  if (v === undefined) return undefined
  const n = Number(v.replace(/[\s,]/g, ''))
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

function isObject(v: unknown): v is JsonObject {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function hasDateField(obj: JsonObject): boolean {
  return Object.keys(obj).some((k) => norm(k) === 'date')
}

/** "Chat History with alice:" → "alice" */
function contactFromKey(key: string): string | undefined {
  const m = /chat\s*history\s*with\s+(.+?):?\s*$/i.exec(key)
  return m ? m[1].trim() : undefined
}

function favoriteKind(path: readonly string[]): FavoriteEvent['kind'] {
  const p = path.join(' ').toLowerCase()
  if (/video/.test(p)) return 'video'
  if (/sound|music/.test(p)) return 'sound'
  if (/hashtag/.test(p)) return 'hashtag'
  if (/effect/.test(p)) return 'effect'
  return 'other'
}

/** Cherche le pseudo de l'utilisateur, de préférence sous une clé "Profile…". */
function findUserName(root: Json): string | undefined {
  let fallback: string | undefined
  const visit = (node: Json, inProfile: boolean, depth: number): string | undefined => {
    if (depth > 12) return undefined
    if (Array.isArray(node)) return undefined
    if (!isObject(node)) return undefined
    for (const [k, v] of Object.entries(node)) {
      if (norm(k) === 'username' && typeof v === 'string' && v.trim()) {
        if (inProfile) return v.trim()
        fallback ??= v.trim()
      }
    }
    for (const [k, v] of Object.entries(node)) {
      const found = visit(v, inProfile || /profile/i.test(k), depth + 1)
      if (found) return found
    }
    return undefined
  }
  // On ne cherche que dans les objets (pas dans les listes, qui contiennent
  // les pseudos des abonnés/abonnements).
  return visit(root, false, 0) ?? fallback
}

function emptyExport(): ParsedExport {
  return {
    views: [],
    likes: [],
    reposts: [],
    favorites: [],
    searches: [],
    shares: [],
    comments: [],
    dms: [],
    following: [],
    sections: new Set(),
  }
}

/**
 * Parcourt le JSON brut et retourne les événements classés.
 * Fonction pure : ne fait aucun appel réseau ni accès au DOM.
 */
export function parseExport(raw: unknown): ParsedExport {
  const out = emptyExport()
  const root = raw as Json

  const walk = (node: Json, path: string[]): void => {
    if (Array.isArray(node)) {
      const objects = node.filter(isObject)
      if (objects.length > 0 && objects.some(hasDateField)) {
        ingest(objects, path)
        return
      }
      node.forEach((child) => walk(child, path))
      return
    }
    if (isObject(node)) {
      for (const [k, v] of Object.entries(node)) walk(v, [...path, k])
    }
  }

  const ingest = (items: JsonObject[], path: string[]): void => {
    const cat = classifyPath(path)
    if (cat === null || cat === 'followers') return
    out.sections.add(cat)

    for (const item of items) {
      const ts = parseTikTokDate(field(item, 'date'))
      if (ts === undefined) continue
      const link = field(item, 'link', 'videolink', 'video link', 'url')
      switch (cat) {
        case 'views':
          out.views.push({ ts, link })
          break
        case 'likes':
          out.likes.push({ ts, link })
          break
        case 'reposts':
          out.reposts.push({ ts, link })
          break
        case 'favorites':
          out.favorites.push({ ts, link, kind: favoriteKind(path) })
          break
        case 'searches': {
          const term = field(item, 'searchterm', 'search term', 'term', 'keyword')
          if (term) out.searches.push({ ts, term })
          break
        }
        case 'shares':
          out.shares.push({
            ts,
            link,
            method: field(item, 'method', 'sharemethod'),
            content: field(item, 'sharedcontent', 'content'),
          })
          break
        case 'comments':
          out.comments.push({
            ts,
            text: field(item, 'comment', 'comments', 'text', 'commentcontent'),
            // Les exports actuels ne donnent pas les likes reçus par commentaire ;
            // on les lit s'ils apparaissent un jour sous l'un de ces noms.
            likes: toCount(field(item, 'likes', 'likecount', 'diggcount', 'likesreceived')),
          })
          break
        case 'dms': {
          const contact = path.map(contactFromKey).findLast((c) => c !== undefined)
          out.dms.push({
            ts,
            contact,
            from: field(item, 'from', 'sender'),
            content: field(item, 'content', 'message', 'text'),
          })
          break
        }
        case 'following':
          out.following.push({ ts, user: field(item, 'username', 'user name', 'user') })
          break
      }
    }
  }

  walk(root, [])
  out.userName = findUserName(root)

  // Les historiques ne sont pas toujours triés : on trie une fois pour toutes.
  for (const key of CATEGORIES) {
    ;(out[key] as { ts: number }[]).sort((a, b) => a.ts - b.ts)
  }
  return out
}

/** Vrai si l'export ne contient aucune donnée exploitable. */
export function isEmptyExport(p: ParsedExport): boolean {
  return CATEGORIES.every((key) => p[key].length === 0)
}
