/** Page d'accueil : promesse, dépôt du fichier, démo, mode d'emploi, confidentialité. */
import type { CSSProperties } from 'react'
import { Dropzone } from './Dropzone'
import { Preview } from './Preview'
import { Shapes } from './Shapes'
import { Icon } from './Icon'
import { themeVars, THEMES } from './theme'

const at = (i: number) => ({ '--i': i }) as CSSProperties

/** Profil GitHub de l'auteur. */
const AUTHOR_URL = 'https://github.com/Lisox400'

const STEPS = [
  {
    title: 'Demande ton export',
    body: (
      <>
        Dans l’app TikTok : <strong>Profil</strong> → <strong>☰</strong> →{' '}
        <strong>Paramètres et confidentialité</strong> → <strong>Compte</strong> →{' '}
        <strong>Télécharger tes données</strong>.
      </>
    ),
  },
  {
    title: 'Choisis bien le format',
    body: (
      <>
        Sélectionne <strong>Toutes les données</strong> et le format <strong>JSON</strong> (pas TXT,
        on ne sait pas le lire), puis valide la demande.
      </>
    ),
  },
  {
    title: 'Dépose-le ici',
    body: (
      <>
        TikTok prépare ton fichier en quelques heures, parfois quelques jours. Télécharge le{' '}
        <strong>.zip</strong> depuis le même menu et glisse-le sur cette page.
      </>
    ),
  },
]

export function Home({
  onFile,
  onDemo,
  repoUrl,
}: {
  onFile: (f: File) => void
  onDemo: () => void
  repoUrl: string
}) {
  return (
    <div className="home">
      <a className="skip-link" href="#depot">
        Aller au dépôt du fichier
      </a>

      <header className="masthead">
        <p className="masthead__brand">
          <span className="masthead__dot" aria-hidden="true" />
          Wrapped<span className="masthead__slash">/</span>TikTok
          <a className="masthead__by" href={AUTHOR_URL}>
            by Lisox
          </a>
        </p>
        <p className="masthead__meta">Projet indépendant · non affilié à TikTok</p>
      </header>

      <main>
        <section className="hero" style={themeVars(THEMES.intro) as CSSProperties}>
          <Shapes
            animate
            shapes={[
              { t: 'circle', c: 'a', x: 92, y: 6, s: 52, drift: 'float' },
              { t: 'halftone', c: 'b', x: 98, y: 96, s: 30, drift: 'spin' },
              { t: 'squiggle', c: 'b', x: 70, y: 46, s: 26, r: -10, drift: 'sway' },
            ]}
          />
          <div className="hero__text animate">
            <h1 className="hero__title display">
              <span className="rise" style={at(0)}>
                <span className="misprint" data-text="Ton année">
                  Ton année
                </span>
              </span>
              <span className="rise hero__title-accent" style={at(1)}>
                <span className="misprint" data-text="de scroll,">
                  de scroll,
                </span>
              </span>
              <span className="rise" style={at(2)}>
                <span className="misprint" data-text="imprimée.">
                  imprimée.
                </span>
              </span>
            </h1>
            <p className="hero__lead rise" style={at(3)}>
              Dépose ton export TikTok et découvre ton récap de l’année : vidéos englouties, heures
              de scroll, recherches avouables (ou pas), et ta personnalité TikTok.
            </p>

            <div id="depot" className="hero__actions rise" style={at(4)}>
              <Dropzone onFile={onFile} />
              <button className="btn btn--ghost hero__demo" onClick={onDemo}>
                Voir une démo
              </button>
            </div>

            <p className="privacy-stamp rise" style={at(5)}>
              <Icon name="lock" />
              <span>
                <strong>Tes données ne quittent jamais ton téléphone.</strong> Tout est calculé dans
                ton navigateur, rien n’est envoyé nulle part.
              </span>
            </p>
          </div>
          <div className="hero__preview rise" style={at(3)}>
            <Preview />
          </div>
        </section>

        <section className="steps" aria-labelledby="steps-title">
          <h2 id="steps-title" className="section-title display">
            Récupérer ton export <span className="section-title__sub">en 3 étapes</span>
          </h2>
          <ol className="steps__list">
            {STEPS.map((s, i) => (
              <li key={s.title} className={`step step--${i + 1}`}>
                <span className="step__n display num" aria-hidden="true">
                  <span className="misprint" data-text={String(i + 1)}>
                    {i + 1}
                  </span>
                </span>
                <h3 className="step__title">{s.title}</h3>
                <p className="step__body">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="privacy" aria-labelledby="privacy-title">
          <Shapes
            animate={false}
            shapes={[
              { t: 'stripes', c: 'a', x: 94, y: 20, s: 30, r: 25 },
              { t: 'arch', c: 'b', x: 6, y: 100, s: 36 },
            ]}
          />
          <h2 id="privacy-title" className="section-title display">
            Zéro serveur. Zéro pisteur.
          </h2>
          <ul className="privacy__list">
            <li>
              <strong>100 % local.</strong> Ton fichier est lu par ton navigateur, sur ton appareil.
              Il n’y a pas de serveur pour le recevoir.
            </li>
            <li>
              <strong>Verrouillé.</strong> La page interdit techniquement toute connexion sortante
              (Content-Security-Policy <code>connect-src 'none'</code>).
            </li>
            <li>
              <strong>Aucun traçage.</strong> Pas d’analytics, pas de cookies, pas de publicité.
            </li>
            <li>
              <strong>Vérifiable.</strong> Le code est ouvert : tu peux le lire, ou couper ton Wi-Fi
              après le chargement de la page — tout continue de marcher.
            </li>
          </ul>
        </section>
      </main>

      <footer className="footer">
        <p className="footer__by">
          Conçu et développé <a href={AUTHOR_URL}>by Lisox</a>.
        </p>
        <p>
          Projet open source, sous licence MIT.
          {repoUrl && (
            <>
              {' '}
              <a href={repoUrl}>Voir le code sur GitHub</a>.
            </>
          )}
        </p>
        <p>
          Projet indépendant, non affilié à TikTok ni à ByteDance, ni approuvé par eux. TikTok est
          une marque de ByteDance Ltd.
        </p>
      </footer>
    </div>
  )
}
