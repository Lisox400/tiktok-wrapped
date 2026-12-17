/** Écrans d'état : chargement, erreur, choix de l'année. */
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import type { LoadStage } from '../worker/protocol'
import type { ParsedExport } from '../core/types'
import { Shapes, type ShapeDef } from './Shapes'
import { THEMES, themeVars, type Theme } from './theme'
import { Icon } from './Icon'
import { fmtInt } from './format'

const at = (i: number) => ({ '--i': i }) as CSSProperties

function Panel({
  theme,
  shapes,
  children,
  label,
}: {
  theme: Theme
  shapes: ShapeDef[]
  children: ReactNode
  label: string
}) {
  const ref = useRef<HTMLElement>(null)
  // Place le focus sur le titre de l'écran pour l'annoncer aux lecteurs d'écran.
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('h1')?.focus()
  }, [])
  return (
    <main
      ref={ref}
      className={`panel${theme.fg === 'paper' ? ' on-dark' : ''}`}
      style={themeVars(theme) as CSSProperties}
      aria-label={label}
    >
      <Shapes shapes={shapes} animate />
      <div className="panel__body animate">{children}</div>
    </main>
  )
}

const STAGE_LABEL: Record<LoadStage, string> = {
  read: 'Lecture du fichier',
  unzip: 'Ouverture du zip',
  parse: 'Analyse de ton année',
}

export function Loading({ progress, stage }: { progress: number; stage: LoadStage }) {
  const pct = Math.round(progress * 100)
  return (
    <Panel
      theme={THEMES.time}
      label="Chargement"
      shapes={[
        { t: 'sun', c: 'a', x: 50, y: 22, s: 90, drift: 'spin' },
        { t: 'halftone', c: 'b', x: 90, y: 92, s: 60 },
      ]}
    >
      <h1 className="panel__title display rise" style={at(0)} tabIndex={-1}>
        On imprime…
      </h1>
      <div
        className="loadbar rise"
        style={at(1)}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={`${STAGE_LABEL[stage]} : ${pct} %`}
      >
        <span className="loadbar__fill" style={{ transform: `scaleX(${progress})` }} />
      </div>
      <p className="panel__line rise num" style={at(2)}>
        {STAGE_LABEL[stage]} · {pct} %
      </p>
      <p className="panel__note rise" style={at(3)}>
        <Icon name="lock" /> Tout se passe sur ton appareil. Rien n’est envoyé.
      </p>
    </Panel>
  )
}

export type AppErrorCode =
  | 'txt-format'
  | 'no-json'
  | 'invalid-json'
  | 'not-tiktok'
  | 'unsupported-file'
  | 'corrupt-zip'
  | 'unknown'

const ERRORS: Record<AppErrorCode, { title: string; body: ReactNode }> = {
  'txt-format': {
    title: 'Oups, c’est la version TXT',
    body: (
      <>
        Ton export a été demandé au format texte. Refais une demande dans TikTok en choisissant le
        format <strong>JSON</strong> : c’est le seul qu’on sait lire. Promis, ça vaut l’attente.
      </>
    ),
  },
  'invalid-json': {
    title: 'Ce JSON est illisible',
    body: <>Le fichier est peut-être incomplet ou abîmé. Retélécharge ton export et réessaie.</>,
  },
  'no-json': {
    title: 'Pas de JSON dans ce zip',
    body: (
      <>
        Ce .zip ne contient pas de fichier JSON. Vérifie que c’est bien l’export TikTok « Toutes les
        données » au format JSON.
      </>
    ),
  },
  'corrupt-zip': {
    title: 'Ce zip est abîmé',
    body: <>Impossible de l’ouvrir. Le téléchargement s’est peut-être interrompu : réessaie.</>,
  },
  'unsupported-file': {
    title: 'Mauvais fichier',
    body: (
      <>
        On attend le <strong>.zip</strong> (ou le <strong>.json</strong>) que TikTok t’envoie, pas
        autre chose.
      </>
    ),
  },
  'not-tiktok': {
    title: 'Rien de TikTok là-dedans',
    body: (
      <>
        Le fichier s’ouvre, mais on n’y trouve ni vidéos vues, ni likes, ni recherches. Est-ce bien
        ton export TikTok ?
      </>
    ),
  },
  unknown: {
    title: 'Quelque chose a coincé',
    body: <>Une erreur inattendue s’est produite. Réessaie, ou teste avec la démo.</>,
  },
}

export function ErrorView({
  code,
  onRetry,
  onDemo,
}: {
  code: AppErrorCode
  onRetry: () => void
  onDemo: () => void
}) {
  const e = ERRORS[code]
  return (
    <Panel
      theme={THEMES.streak}
      label="Erreur"
      shapes={[
        { t: 'zigzag', c: 'b', x: 80, y: 12, s: 60, drift: 'sway' },
        { t: 'blob', c: 'a', x: 6, y: 92, s: 70 },
      ]}
    >
      <p className="kicker rise" style={at(0)}>
        <span className="kicker__n">Erreur</span>
        <span>Le fichier n’a pas pu être lu</span>
      </p>
      <h1 className="panel__title display rise" style={at(1)} tabIndex={-1} role="alert">
        {e.title}
      </h1>
      <p className="panel__line rise" style={at(2)}>
        {e.body}
      </p>
      <div className="panel__actions rise" style={at(3)}>
        <button className="btn" onClick={onRetry}>
          Choisir un autre fichier
        </button>
        <button className="btn btn--ghost" onClick={onDemo}>
          Voir la démo
        </button>
      </div>
    </Panel>
  )
}

const SECTION_LABELS: [keyof ParsedExport, string][] = [
  ['views', 'vidéos vues'],
  ['likes', 'likes'],
  ['reposts', 'reposts'],
  ['favorites', 'favoris'],
  ['searches', 'recherches'],
  ['shares', 'partages'],
  ['comments', 'commentaires'],
  ['dms', 'messages'],
  ['following', 'abonnements'],
]

export function Ready({
  parsed,
  years,
  year,
  onYear,
  onStart,
  onBack,
  demo,
}: {
  parsed: ParsedExport
  years: number[]
  year: number
  onYear: (y: number) => void
  onStart: () => void
  onBack: () => void
  demo: boolean
}) {
  const found = SECTION_LABELS.filter(([k]) => (parsed[k] as unknown[]).length > 0)
  const missing = SECTION_LABELS.filter(([k]) => (parsed[k] as unknown[]).length === 0)
  return (
    <Panel
      theme={THEMES.personality}
      label="Prêt"
      shapes={[
        { t: 'sun', c: 'b', x: 88, y: 10, s: 60, drift: 'spin' },
        { t: 'halftone', c: 'a', x: 94, y: 96, s: 50 },
      ]}
    >
      <p className="kicker rise" style={at(0)}>
        <span className="kicker__n">{demo ? 'Démo' : 'Prêt'}</span>
        <span>{demo ? 'Données 100 % inventées' : 'Export lu avec succès'}</span>
      </p>
      <h1 className="panel__title display rise" style={at(1)} tabIndex={-1}>
        {parsed.userName ? `Salut @${parsed.userName}\u202f!` : 'C’est prêt\u202f!'}
      </h1>
      <p className="panel__line rise" style={at(2)}>
        On a trouvé{' '}
        {found.map(([k, l]) => `${fmtInt((parsed[k] as unknown[]).length)} ${l}`).join(', ')}.
        {missing.length > 0 && (
          <> Pas de {missing.map(([, l]) => l).join(', ')} : ces écrans seront sautés.</>
        )}
      </p>

      <fieldset className="years rise" style={at(3)}>
        <legend className="years__legend">Quelle année ?</legend>
        <div className="years__list">
          {years.map((y) => (
            <label key={y} className={`year${y === year ? ' is-on' : ''}`}>
              <input
                type="radio"
                name="year"
                value={y}
                checked={y === year}
                onChange={() => onYear(y)}
                className="sr-only"
              />
              <span className="num">{y}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="panel__actions rise" style={at(4)}>
        <button className="btn" onClick={onStart}>
          <Icon name="play" />
          Lancer mon Wrapped {year}
        </button>
        <button className="btn btn--ghost" onClick={onBack}>
          Autre fichier
        </button>
      </div>
    </Panel>
  )
}
