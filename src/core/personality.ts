/**
 * Déduction d'une "personnalité TikTok" à partir des stats de l'année.
 * Chaque profil a un score = valeur observée / seuil ; le plus haut score ≥ 1
 * l'emporte, sinon on retombe sur un profil par défaut.
 */
import type { WrappedStats } from './stats'

export type PersonalityId =
  | 'night-owl'
  | 'binge-watcher'
  | 'compulsive-searcher'
  | 'heart-giver'
  | 'ambassador'
  | 'chatterbox'
  | 'commentator'
  | 'early-bird'
  | 'regular'
  | 'collector'
  | 'tourist'

export interface Personality {
  id: PersonalityId
  title: string
  description: string
  /** Score du profil retenu (≥ 1 sauf pour le profil par défaut). */
  score: number
}

const PROFILES: Record<PersonalityId, { title: string; description: string }> = {
  'night-owl': {
    title: 'Oiseau de nuit',
    description:
      'Quand tout le monde dort, toi tu scrolles. Ton pouce ne connaît pas le couvre-feu.',
  },
  'binge-watcher': {
    title: 'Binge-watcher',
    description:
      '« Encore une dernière vidéo. » Tu l’as dit des milliers de fois. On t’a cru·e à chaque fois.',
  },
  'compulsive-searcher': {
    title: 'Chercheur·se compulsif·ve',
    description:
      'Tu ne subis pas l’algo : tu sais ce que tu veux, et tu le tapes dans la barre de recherche.',
  },
  'heart-giver': {
    title: 'Cœur sur la main',
    description: 'Un double tap par-ci, un double tap par-là. Les créateurs t’adorent.',
  },
  ambassador: {
    title: 'Ambassadeur·rice',
    description:
      'Une vidéo drôle ne reste jamais longtemps dans ton téléphone : tes potes la reçoivent dans la minute.',
  },
  chatterbox: {
    title: 'Pipelette',
    description: 'TikTok, pour toi, c’est surtout une messagerie avec des vidéos autour.',
  },
  commentator: {
    title: 'Éditorialiste',
    description: 'Tu as toujours un avis, et la section commentaires en profite.',
  },
  'early-bird': {
    title: 'Lève-tôt',
    description: 'Café, réveil, TikTok. Tu commences la journée avec le pouce en échauffement.',
  },
  regular: {
    title: 'Fidèle au poste',
    description: 'Pas un jour sans. Ta régularité ferait pâlir un coach sportif.',
  },
  collector: {
    title: 'Collectionneur·se',
    description: 'Tu mets de côté tout ce qui te plaît. Tes favoris sont un musée.',
  },
  tourist: {
    title: 'Touriste éclairé·e',
    description: 'Tu passes, tu regardes, tu repars. Un usage sain, presque suspect.',
  },
}

type Input = Omit<WrappedStats, 'personality'>

export function pickPersonality(s: Input): Personality {
  const v = s.views
  const views = v?.count ?? 0
  const activeDays = v?.activeDays ?? 0
  const minutesPerDay = activeDays ? (v?.estimatedMinutes ?? 0) / activeDays : 0

  // Les seuils sont calibrés pour un usage "marqué" ; un score de 1 = profil atteint.
  const scores: [PersonalityId, number][] = [
    ['night-owl', views >= 200 ? (v?.nightOwlPct ?? 0) / 15 : 0],
    ['early-bird', views >= 200 ? (v?.earlyBirdPct ?? 0) / 20 : 0],
    ['binge-watcher', minutesPerDay / 60],
    ['regular', (v?.longestStreak.days ?? 0) / 90],
    ['compulsive-searcher', (s.searches?.count ?? 0) / 400],
    ['heart-giver', views >= 200 ? (s.likes?.count ?? 0) / views / 0.12 : 0],
    ['ambassador', (s.shares?.count ?? 0) / 150],
    ['chatterbox', (s.dms?.sent ?? 0) / 1500],
    ['commentator', (s.comments?.count ?? 0) / 150],
    ['collector', (s.favorites?.count ?? 0) / 200],
  ]

  let best: [PersonalityId, number] = ['tourist', 0]
  for (const entry of scores) if (entry[1] > best[1]) best = entry
  const id = best[1] >= 1 ? best[0] : 'tourist'
  return { id, ...PROFILES[id], score: best[1] }
}
