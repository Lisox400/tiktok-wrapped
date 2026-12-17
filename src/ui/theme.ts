/** Palette Riso et thèmes d'écran (fond, encre du texte, deux encres de formes). */

export const INK = {
  paper: '#f4efe6',
  ink: '#1d1b33',
  pink: '#ff48b0',
  blue: '#0078bf',
  yellow: '#ffe800',
  green: '#00a95c',
  orange: '#ff6c2f',
  rose: '#ffb3c7',
  federal: '#3d5588',
} as const

export type InkName = keyof typeof INK

export interface Theme {
  bg: InkName
  /** Encre du texte : toujours "ink" sur fond clair, "paper" sur fond sombre. */
  fg: 'ink' | 'paper'
  /** Encres des formes et du défaut de calage. */
  a: InkName
  b: InkName
}

export const THEMES = {
  intro: { bg: 'paper', fg: 'ink', a: 'pink', b: 'blue' },
  views: { bg: 'pink', fg: 'ink', a: 'blue', b: 'yellow' },
  time: { bg: 'yellow', fg: 'ink', a: 'blue', b: 'pink' },
  months: { bg: 'paper', fg: 'ink', a: 'green', b: 'pink' },
  rhythm: { bg: 'green', fg: 'ink', a: 'yellow', b: 'blue' },
  night: { bg: 'ink', fg: 'paper', a: 'pink', b: 'blue' },
  streak: { bg: 'orange', fg: 'ink', a: 'yellow', b: 'pink' },
  likes: { bg: 'rose', fg: 'ink', a: 'pink', b: 'blue' },
  searches: { bg: 'paper', fg: 'ink', a: 'blue', b: 'yellow' },
  social: { bg: 'federal', fg: 'paper', a: 'pink', b: 'yellow' },
  comments: { bg: 'paper', fg: 'ink', a: 'pink', b: 'green' },
  dms: { bg: 'yellow', fg: 'ink', a: 'pink', b: 'green' },
  following: { bg: 'green', fg: 'ink', a: 'pink', b: 'yellow' },
  personality: { bg: 'pink', fg: 'ink', a: 'blue', b: 'yellow' },
  summary: { bg: 'paper', fg: 'ink', a: 'pink', b: 'blue' },
} as const satisfies Record<string, Theme>

/** Variables CSS d'un thème, à poser en style inline sur le conteneur. */
export function themeVars(t: Theme): Record<string, string> {
  return {
    '--bg': INK[t.bg],
    '--fg': INK[t.fg],
    '--a': INK[t.a],
    '--b': INK[t.b],
    '--shadow-ink': INK[t.a],
  }
}
