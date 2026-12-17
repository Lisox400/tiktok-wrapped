/**
 * Aperçu animé du rendu sur la page d'accueil : un mini téléphone qui fait
 * défiler trois écrans fictifs en boucle (CSS pur, figé si mouvements réduits).
 */
import type { CSSProperties } from 'react'
import { Shapes, type ShapeDef } from './Shapes'
import { THEMES, themeVars, type Theme } from './theme'

const FRAMES: { theme: Theme; kicker: string; big: string; line: string; shapes: ShapeDef[] }[] = [
  {
    theme: THEMES.views,
    kicker: 'Vidéos vues',
    big: '12 408',
    line: 'vidéos cette année.',
    shapes: [
      { t: 'sun', c: 'b', x: 86, y: 14, s: 70, drift: 'spin' },
      { t: 'blob', c: 'a', x: 8, y: 88, s: 80 },
    ],
  },
  {
    theme: THEMES.time,
    kicker: 'Temps passé',
    big: '214 h',
    line: 'de scroll, environ.',
    shapes: [
      { t: 'ring', c: 'a', x: 84, y: 18, s: 60 },
      { t: 'arch', c: 'b', x: 24, y: 98, s: 90 },
    ],
  },
  {
    theme: THEMES.night,
    kicker: 'Le verdict',
    big: 'Oiseau de nuit',
    line: 'Ton pouce ne connaît pas le couvre-feu.',
    shapes: [
      { t: 'circle', c: 'a', x: 80, y: 16, s: 46 },
      { t: 'circle', c: 'b', x: 90, y: 12, s: 40 },
      { t: 'star', c: 'a', x: 16, y: 86, s: 22, drift: 'spin' },
    ],
  },
]

export function Preview() {
  return (
    <figure className="preview" aria-label="Aperçu d’un Wrapped fictif">
      <div className="preview__phone">
        <div className="preview__bars" aria-hidden="true">
          {FRAMES.map((_, i) => (
            <span key={i} style={{ '--k': i } as CSSProperties} />
          ))}
        </div>
        {FRAMES.map((f, i) => (
          <div
            key={i}
            className={`preview__frame preview__frame--${i}${f.theme.fg === 'paper' ? ' on-dark' : ''}`}
            style={{ ...themeVars(f.theme), '--k': i } as CSSProperties}
            aria-hidden="true"
          >
            <Shapes shapes={f.shapes} animate={false} />
            <div className="preview__body">
              <p className="preview__kicker">{f.kicker}</p>
              <p className={`preview__big display${f.big.length > 8 ? ' is-long' : ''}`}>
                <span className="misprint" data-text={f.big}>
                  {f.big}
                </span>
              </p>
              <p className="preview__line">{f.line}</p>
            </div>
          </div>
        ))}
      </div>
      <figcaption className="sr-only">
        Exemple d’écrans : 12 408 vidéos vues, environ 214 heures de scroll, personnalité « Oiseau
        de nuit ».
      </figcaption>
    </figure>
  )
}
