/**
 * Générateur de données factices réalistes pour le bouton "Voir une démo".
 * Produit un JSON au format d'export récent, qui passe ensuite par le vrai
 * parseur : la démo exerce donc exactement le même chemin que les vraies données.
 * Tout est inventé : pseudos, recherches et messages sont fictifs.
 */

/** PRNG déterministe (mulberry32), pour une démo identique à chaque fois. */
function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function weighted<T>(rand: () => number, items: readonly (readonly [T, number])[]): T {
  const total = items.reduce((s, [, w]) => s + w, 0)
  let r = rand() * total
  for (const [item, w] of items) {
    r -= w
    if (r <= 0) return item
  }
  return items[items.length - 1][0]
}

/** Format TikTok : "YYYY-MM-DD HH:MM:SS" en UTC. */
function fmt(ts: number): string {
  return new Date(ts).toISOString().slice(0, 19).replace('T', ' ')
}

function videoLink(rand: () => number): string {
  const id = Math.floor(7.1e18 + rand() * 4e17).toString()
  return `https://www.tiktokv.com/share/video/${id}/`
}

// Heure locale de début de session : pic le soir, un peu de nuit, un peu le matin.
const HOUR_WEIGHTS: [number, number][] = [
  [0, 6],
  [1, 4],
  [2, 2],
  [3, 1],
  [4, 0.5],
  [5, 0.5],
  [6, 1],
  [7, 3],
  [8, 3],
  [9, 2],
  [10, 2],
  [11, 2],
  [12, 5],
  [13, 5],
  [14, 3],
  [15, 3],
  [16, 4],
  [17, 5],
  [18, 6],
  [19, 6],
  [20, 8],
  [21, 10],
  [22, 11],
  [23, 9],
]

const SEARCHES: [string, number][] = [
  ['recette pâtes crémeuses', 14],
  ['Recette pates cremeuses', 4],
  ['outfit hiver', 11],
  ['chat qui parle', 10],
  ['astuce rangement', 8],
  ['playlist sport', 7],
  ['road trip portugal', 6],
  ['nail art', 5],
  ['montage pc', 5],
  ['croissant maison', 4],
  ['minecraft build', 4],
  ['chanson du moment', 6],
  ['skincare routine', 3],
  ['plante qui meurt', 3],
  ['blague nulle', 3],
  ['tuto crochet', 2],
  ['velo gravel', 2],
]

const SHARE_METHODS: [string, number][] = [
  ['chat_merge', 50],
  ['whatsapp', 20],
  ['copy', 15],
  ['instagram', 8],
  ['snapchat', 7],
]

// Interlocuteurs entièrement fictifs.
const CONTACTS: [string, number][] = [
  ['camille.pxl', 40],
  ['nono_du_75', 25],
  ['lea.mirabelle', 18],
  ['tom_bricole', 10],
  ['grand.frere', 7],
]

// Commentaires fictifs.
const COMMENTS = [
  'la fin m’a achevé',
  'pourquoi c’est exactement moi',
  'je l’ai regardée 4 fois de suite',
  'le chat a plus de talent que moi',
  'quelqu’un a la recette exacte ?',
  'tuto validé, ça marche vraiment',
  'la musique est trop bien, c’est quoi ?',
  'je tag mon frère direct',
]

const MESSAGES = [
  'mdrrr',
  'regarde ça',
  'c’est trop nous',
  'on y va ce week-end ?',
  'jpp',
  'non mais sérieux',
  'je meurs',
  'tu dors ?',
  'grave',
  'ok ok',
  'envoie la recette',
]

export const DEMO_USERNAME = 'demo.scrolleur'

/**
 * Génère un export fictif couvrant l'année précédente et l'année en cours
 * jusqu'à `now`.
 */
export function generateDemoExport(now: Date = new Date(), seed = 2024): unknown {
  const rand = rng(seed)
  const start = new Date(now.getFullYear() - 1, 0, 1)

  const views: { Date: string; Link: string }[] = []
  const likes: { date: string; link: string }[] = []
  const reposts: { Date: string; Link: string }[] = []
  const favorites: { Date: string; Link: string }[] = []
  const searches: { Date: string; SearchTerm: string }[] = []
  const shares: { Date: string; SharedContent: string; Link: string; Method: string }[] = []
  const comments: { date: string; comment: string; photo: string; url: string }[] = []
  const following: { Date: string; UserName: string }[] = []
  const chats: Record<string, { Date: string; From: string; Content: string }[]> = {}

  for (let day = new Date(start); day < now; day.setDate(day.getDate() + 1)) {
    // Quelques jours "off", plus fréquents en été.
    const summer = day.getMonth() >= 6 && day.getMonth() <= 7
    if (rand() < (summer ? 0.14 : 0.05)) continue

    const weekend = day.getDay() === 0 || day.getDay() === 6
    const sessions = 1 + Math.floor(rand() * (weekend ? 5 : 4))
    for (let s = 0; s < sessions; s++) {
      const hour = weighted(rand, HOUR_WEIGHTS)
      let t = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        hour,
        Math.floor(rand() * 60),
      ).getTime()
      const length = 5 + Math.floor(-Math.log(1 - rand()) * 28)
      for (let i = 0; i < length && t < now.getTime(); i++) {
        const link = videoLink(rand)
        views.push({ Date: fmt(t), Link: link })
        if (rand() < 0.09) likes.push({ date: fmt(t + 4000), link })
        if (rand() < 0.008) favorites.push({ Date: fmt(t + 6000), Link: link })
        if (rand() < 0.004) reposts.push({ Date: fmt(t + 7000), Link: link })
        if (rand() < 0.006) {
          shares.push({
            Date: fmt(t + 8000),
            SharedContent: 'video',
            Link: link,
            Method: weighted(rand, SHARE_METHODS),
          })
        }
        if (rand() < 0.002) {
          comments.push({
            date: fmt(t + 9000),
            comment: COMMENTS[Math.floor(rand() * COMMENTS.length)],
            photo: 'N/A',
            url: '',
          })
        }
        t += 6000 + Math.floor(rand() * rand() * 70000)
      }
    }

    if (rand() < 0.55) {
      const n = 1 + Math.floor(rand() * 2)
      for (let i = 0; i < n; i++) {
        const ts = new Date(
          day.getFullYear(),
          day.getMonth(),
          day.getDate(),
          12 + Math.floor(rand() * 11),
        ).getTime()
        searches.push({ Date: fmt(ts + i * 30000), SearchTerm: weighted(rand, SEARCHES) })
      }
    }

    if (rand() < 0.6) {
      const contact = weighted(rand, CONTACTS)
      const key = `Chat History with ${contact}:`
      const conv = (chats[key] ??= [])
      const n = 2 + Math.floor(rand() * 8)
      let ts = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        17 + Math.floor(rand() * 6),
        Math.floor(rand() * 60),
      ).getTime()
      for (let i = 0; i < n; i++) {
        const mine = rand() < 0.55
        const content =
          rand() < 0.35
            ? `https://www.tiktokv.com/share/video/${Math.floor(7.2e18 + rand() * 1e17)}/`
            : MESSAGES[Math.floor(rand() * MESSAGES.length)]
        conv.push({ Date: fmt(ts), From: mine ? DEMO_USERNAME : contact, Content: content })
        ts += 20000 + Math.floor(rand() * 300000)
      }
    }

    if (rand() < 0.12) {
      following.push({
        Date: fmt(day.getTime() + 20 * 3600e3),
        UserName: `createur_${Math.floor(rand() * 9000 + 1000)}`,
      })
    }
  }

  return {
    'Profile And Settings': {
      'Profile Info': { ProfileMap: { userName: DEMO_USERNAME, bioDescription: 'compte de démo' } },
    },
    'Your Activity': {
      'Watch History': { VideoList: views.reverse() },
      'Like List': { ItemFavoriteList: likes.reverse() },
      Reposts: { RepostList: reposts },
      'Favorite Videos': { FavoriteVideoList: favorites },
      Searches: { SearchList: searches.reverse() },
      'Share History': { ShareHistoryList: shares },
      Following: { Following: following },
    },
    Comment: { Comments: { CommentsList: comments } },
    'Direct Message': { 'Direct Messages': { ChatHistory: chats } },
  }
}
