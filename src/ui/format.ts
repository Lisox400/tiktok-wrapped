/** Formatage et libellés en français. */

const nf = new Intl.NumberFormat('fr-FR')
export const fmtInt = (n: number): string => nf.format(Math.round(n))

export const MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
]
export const WEEKDAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']

/** "mars" → "en mars", "avril" → "en avril" ; utile dans les phrases. */
export const monthName = (m: number): string => MONTHS[m] ?? ''

const dayFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' })
const dayLongFmt = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/** "2025-03-14" (jour local) → "14 mars". */
export function fmtDayKey(key: string, long = false): string {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(y, m - 1, d, 12)
  return (long ? dayLongFmt : dayFmt).format(date)
}

export function fmtDate(ts: number): string {
  return dayFmt.format(new Date(ts))
}

export function fmtHour(h: number): string {
  return `${h} h`
}

/** "1 vidéo" / "2 vidéos" */
export function plural(n: number, one: string, many: string): string {
  return Math.abs(n) >= 2 ? many : one
}

const SHARE_METHODS: Record<string, string> = {
  chat_merge: 'en message privé TikTok',
  chat: 'en message privé TikTok',
  copy: 'en copiant le lien',
  copylink: 'en copiant le lien',
  whatsapp: 'sur WhatsApp',
  whatsapp_status: 'en statut WhatsApp',
  instagram: 'sur Instagram',
  instagram_dm: 'en DM Instagram',
  instagram_stories: 'en story Instagram',
  snapchat: 'sur Snapchat',
  messenger: 'sur Messenger',
  facebook: 'sur Facebook',
  sms: 'par SMS',
  telegram: 'sur Telegram',
  twitter: 'sur X',
  x: 'sur X',
  email: 'par e-mail',
  discord: 'sur Discord',
  download: 'en téléchargeant la vidéo',
  more: 'via le menu de partage',
  system: 'via le menu de partage',
}

export function shareMethodLabel(method: string): string {
  const key = method.toLowerCase().replace(/[\s-]/g, '_')
  return SHARE_METHODS[key] ?? `via « ${method} »`
}

/** Équivalence ludique pour un temps en minutes (phrase complète). */
export function timeEquivalent(minutes: number): string {
  const hours = minutes / 60
  if (hours >= 48) {
    const days = Math.floor(hours / 24)
    return `Soit ${fmtInt(days)} jours complets, nuits comprises.`
  }
  if (hours >= 4) {
    const films = Math.round(hours / 2)
    return `De quoi enchaîner ${fmtInt(films)} films de deux heures.`
  }
  if (minutes >= 45) return 'À peu près un épisode de série.'
  return 'Une pause café, en gros.'
}

/** Espace fine insécable, avant « ! ? : ; » à la française. */
export const NNBSP = ' '
