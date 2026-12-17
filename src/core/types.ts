/**
 * Types partagés du cœur métier (parseur + statistiques).
 * Aucune dépendance au DOM ni à React : tout ici est testable sous Node.
 */

/** Catégories d'événements reconnues dans l'export TikTok. */
export type Category =
  | 'views'
  | 'likes'
  | 'reposts'
  | 'favorites'
  | 'searches'
  | 'shares'
  | 'comments'
  | 'dms'
  | 'following'

/** Toutes les catégories, dans l'ordre d'affichage. */
export const CATEGORIES: readonly Category[] = [
  'views',
  'likes',
  'reposts',
  'favorites',
  'searches',
  'shares',
  'comments',
  'dms',
  'following',
]

/** Horodatage en millisecondes depuis l'epoch (UTC). */
export type Timestamp = number

export interface ViewEvent {
  ts: Timestamp
  link?: string
}

export interface LikeEvent {
  ts: Timestamp
  link?: string
}

export interface FavoriteEvent {
  ts: Timestamp
  link?: string
  /** Sous-type déduit du chemin : vidéos, sons, hashtags, effets… */
  kind: 'video' | 'sound' | 'hashtag' | 'effect' | 'other'
}

export interface SearchEvent {
  ts: Timestamp
  term: string
}

export interface ShareEvent {
  ts: Timestamp
  method?: string
  content?: string
  link?: string
}

export interface RepostEvent {
  ts: Timestamp
  link?: string
}

export interface CommentEvent {
  ts: Timestamp
  text?: string
  /** Likes reçus par le commentaire, seulement si l'export le fournit. */
  likes?: number
}

export interface DmEvent {
  ts: Timestamp
  /** Interlocuteur de la conversation (déduit de la clé "Chat History with X:"). */
  contact?: string
  from?: string
  content?: string
}

export interface FollowEvent {
  ts: Timestamp
  user?: string
}

export interface ParsedExport {
  userName?: string
  views: ViewEvent[]
  likes: LikeEvent[]
  reposts: RepostEvent[]
  favorites: FavoriteEvent[]
  searches: SearchEvent[]
  shares: ShareEvent[]
  comments: CommentEvent[]
  dms: DmEvent[]
  following: FollowEvent[]
  /** Catégories pour lesquelles une section a été trouvée (même vide). */
  sections: Set<Category>
}
