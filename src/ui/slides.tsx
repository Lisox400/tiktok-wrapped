/**
 * Écrans du Wrapped. Chaque écran est construit à partir des stats ;
 * un écran dont les données manquent n'est tout simplement pas créé.
 */
import type { CSSProperties, ReactNode } from 'react'
import type { WrappedStats } from '../core/stats'
import { THEMES, type Theme } from './theme'
import type { ShapeDef } from './Shapes'
import {
  fmtDate,
  fmtDayKey,
  fmtInt,
  monthName,
  plural,
  shareMethodLabel,
  timeEquivalent,
  WEEKDAYS,
} from './format'
import { Big, BigNum, CountText, HourClock, Kicker, Line, MonthBars } from './SlideParts'

export interface SlideDef {
  id: string
  theme: Theme
  shapes: ShapeDef[]
  /** Titre court annoncé aux lecteurs d'écran. */
  label: string
  render: (active: boolean) => ReactNode
}

const at = (i: number): CSSProperties => ({ '--i': i }) as CSSProperties

/* -------------------------------------------------------------------------- */
/* Petites phrases                                                             */
/* -------------------------------------------------------------------------- */

const MONTH_QUIPS: Record<number, string> = {
  0: 'Les bonnes résolutions ont tenu… trois jours.',
  6: 'Les vacances, ça creuse.',
  7: 'L’été, la plage, et ton téléphone à 4 %.',
  8: 'La rentrée ? Quelle rentrée ?',
  10: 'Novembre, gris dehors, fluo sur ton écran.',
  11: 'Les fêtes : l’excuse parfaite.',
}

function nightQuip(pct: number): string {
  if (pct >= 20) return 'Oiseau de nuit certifié. Ton lit se sent un peu seul.'
  if (pct >= 8) return 'Quelques nuits blanches au compteur, on ne juge pas.'
  if (pct >= 2) return 'Une insomnie de temps en temps, rien de grave.'
  return 'Tu dors la nuit. Sincèrement : respect.'
}

/* -------------------------------------------------------------------------- */
/* Construction de la liste d'écrans                                           */
/* -------------------------------------------------------------------------- */

export function buildSlides(s: WrappedStats): SlideDef[] {
  const slides: SlideDef[] = []
  let n = 0
  const add = (
    def: Omit<SlideDef, 'render'> & { render: (active: boolean, n: number) => ReactNode },
  ) => {
    const num = ++n
    slides.push({ ...def, render: (active) => def.render(active, num) })
  }

  // 1. Intro
  add({
    id: 'intro',
    theme: THEMES.intro,
    label: `Ton année ${s.year} sur TikTok`,
    shapes: [
      { t: 'circle', c: 'a', x: 88, y: 14, s: 78, drift: 'float' },
      { t: 'halftone', c: 'b', x: 8, y: 98, s: 60, drift: 'spin' },
      { t: 'squiggle', c: 'b', x: 82, y: 94, s: 40, r: -12, drift: 'sway' },
    ],
    render: (_a, k) => (
      <>
        <Kicker n={k}>Édition annuelle</Kicker>
        <div className="stack">
          <Big i={1}>Ton année</Big>
          <p className="intro-year display num rise" style={at(2)}>
            <span className="misprint" data-text={String(s.year)}>
              {s.year}
            </span>
          </p>
          <Big i={3}>sur TikTok</Big>
        </div>
        <Line i={4}>
          {s.userName ? (
            <>
              Salut <strong>@{s.userName}</strong>
              {'\u202f'}! On a épluché ton export.
            </>
          ) : (
            <>Salut toi{'\u202f'}! On a épluché ton export.</>
          )}{' '}
          Spoiler : ton pouce a bien bossé.
        </Line>
        <p className="hint rise" style={at(5)}>
          Touche à droite pour continuer
        </p>
      </>
    ),
  })

  const v = s.views
  if (v) {
    const perDay = v.activeDays ? Math.round(v.count / v.activeDays) : v.count
    add({
      id: 'views',
      theme: THEMES.views,
      label: `${fmtInt(v.count)} vidéos regardées`,
      shapes: [
        { t: 'sun', c: 'b', x: 84, y: 12, s: 70, drift: 'spin' },
        { t: 'blob', c: 'a', x: 2, y: 102, s: 70, r: 20, drift: 'float' },
        { t: 'zigzag', c: 'a', x: 80, y: 90, s: 44 },
      ],
      render: (active, k) => (
        <>
          <Kicker n={k}>Vidéos vues</Kicker>
          <div className="stack">
            <Line i={1} className="line--lead">
              Cette année, tu as regardé
            </Line>
            <BigNum value={v.count} active={active} i={2} />
            <Big i={3}>{plural(v.count, 'vidéo.', 'vidéos.')}</Big>
          </div>
          <Line i={4}>
            Environ <strong>{fmtInt(perDay)}</strong> par jour où tu as ouvert l’app.{' '}
            {perDay > 100 ? 'Le scroll infini porte bien son nom.' : 'Un rythme de croisière.'}
          </Line>
        </>
      ),
    })

    if (v.estimatedMinutes > 0) {
      const hours = v.estimatedMinutes / 60
      const inHours = v.estimatedMinutes >= 120
      add({
        id: 'time',
        theme: THEMES.time,
        label: `Environ ${inHours ? `${fmtInt(hours)} heures` : `${v.estimatedMinutes} minutes`} passées`,
        shapes: [
          { t: 'ring', c: 'a', x: 86, y: 18, s: 64, drift: 'float' },
          { t: 'arch', c: 'b', x: 22, y: 96, s: 90 },
          { t: 'halftone', c: 'a', x: 96, y: 96, s: 44, drift: 'spin' },
        ],
        render: (active, k) => (
          <>
            <Kicker n={k}>Temps passé</Kicker>
            <div className="stack">
              <Line i={1} className="line--lead">
                Ton pouce a fait défiler environ
              </Line>
              <BigNum value={inHours ? hours : v.estimatedMinutes} active={active} i={2} />
              <Big i={3}>{inHours ? 'heures.' : 'minutes.'}</Big>
            </div>
            <Line i={4}>{timeEquivalent(v.estimatedMinutes)}</Line>
            <p className="footnote rise" style={at(5)}>
              Estimation : on additionne les écarts de moins de 5 minutes entre deux vidéos.
            </p>
          </>
        ),
      })
    }

    add({
      id: 'months',
      theme: THEMES.months,
      label: `Ton mois le plus actif : ${monthName(v.topMonth.value)}`,
      shapes: [
        { t: 'blob', c: 'a', x: 92, y: 8, s: 62, r: -30, drift: 'float' },
        { t: 'stripes', c: 'b', x: 10, y: 14, s: 48, r: 20 },
      ],
      render: (_a, k) => (
        <>
          <Kicker n={k}>Ton mois</Kicker>
          <div className="stack">
            <Line i={1} className="line--lead">
              Le mois où tu as le plus scrollé :
            </Line>
            <Big i={2} className="bigword--xl">
              {monthName(v.topMonth.value)}
            </Big>
          </div>
          <MonthBars data={v.byMonth} top={v.topMonth.value} />
          <Line i={4}>
            <strong>{fmtInt(v.topMonth.count)}</strong> vidéos ce mois-là.{' '}
            {MONTH_QUIPS[v.topMonth.value] ?? 'Il s’est passé quelque chose, non ?'}
          </Line>
        </>
      ),
    })

    add({
      id: 'rhythm',
      theme: THEMES.rhythm,
      label: `Ton jour préféré : le ${WEEKDAYS[v.topWeekday.value]}, à ${v.topHour.value} heures`,
      shapes: [
        { t: 'sun', c: 'a', x: 90, y: 10, s: 54, drift: 'spin' },
        { t: 'circle', c: 'b', x: 0, y: 103, s: 50 },
      ],
      render: (_a, k) => (
        <>
          <Kicker n={k}>Ton rythme</Kicker>
          <div className="stack">
            <Line i={1} className="line--lead">
              Ton jour de prédilection :
            </Line>
            <Big i={2}>{`le ${WEEKDAYS[v.topWeekday.value]}`}</Big>
            <Line i={3} className="line--lead">
              et ton heure de pointe : <strong className="num">{v.topHour.value} h</strong>
            </Line>
          </div>
          <HourClock data={v.byHour} top={v.topHour.value} />
          <Line i={5}>
            Record absolu : <strong>{fmtInt(v.recordDay.count)} vidéos</strong> le{' '}
            {fmtDayKey(v.recordDay.value, true)}. Tout va bien ?
          </Line>
        </>
      ),
    })

    add({
      id: 'night',
      theme: THEMES.night,
      label: `${Math.round(v.nightOwlPct)} % de tes vidéos entre minuit et 5 heures`,
      shapes: [
        { t: 'circle', c: 'a', x: 82, y: 16, s: 46, drift: 'float' },
        { t: 'circle', c: 'b', x: 91, y: 12, s: 40, drift: 'float' },
        { t: 'star', c: 'a', x: 14, y: 84, s: 22, r: 10, drift: 'spin' },
        { t: 'star', c: 'b', x: 32, y: 94, s: 12, r: -8, drift: 'spin' },
      ],
      render: (active, k) => (
        <>
          <Kicker n={k}>Après minuit</Kicker>
          <div className="stack">
            <BigNum
              value={v.nightOwlPct}
              decimals={v.nightOwlPct < 10 ? 1 : 0}
              suffix=" %"
              active={active}
              i={1}
            />
            <Line i={2} className="line--lead">
              de tes vidéos, regardées entre minuit et 5 h du matin.
            </Line>
          </div>
          <Line i={3}>{nightQuip(v.nightOwlPct)}</Line>
        </>
      ),
    })

    if (v.longestStreak.days >= 2) {
      const st = v.longestStreak
      add({
        id: 'streak',
        theme: THEMES.streak,
        label: `${st.days} jours d'affilée`,
        shapes: [
          { t: 'zigzag', c: 'b', x: 76, y: 12, s: 64, r: -8, drift: 'sway' },
          { t: 'halftone', c: 'a', x: 6, y: 101, s: 64, drift: 'spin' },
        ],
        render: (active, k) => (
          <>
            <Kicker n={k}>Ta plus longue série</Kicker>
            <div className="stack">
              <BigNum value={st.days} active={active} i={1} />
              <Big i={2}>jours d’affilée</Big>
            </div>
            <Line i={3}>
              Du <strong>{fmtDayKey(st.start)}</strong> au <strong>{fmtDayKey(st.end)}</strong>, pas
              un seul jour sans TikTok.{' '}
              {st.days >= 100
                ? 'C’est plus une série, c’est un mode de vie.'
                : 'Une belle régularité.'}
            </Line>
          </>
        ),
      })
    }
  }

  if (s.likes || s.reposts || s.favorites) {
    const likes = s.likes
    const rp = s.reposts
    const fav = s.favorites
    // Vidéos enregistrées si on sait les distinguer, sinon tous les favoris.
    const saved = fav ? fav.videos || fav.count : 0
    const savedLabel = fav?.videos
      ? plural(saved, 'vidéo enregistrée', 'vidéos enregistrées')
      : 'favoris'
    const minis = [
      ...(likes && rp ? [{ n: rp.count, l: plural(rp.count, 'repost', 'reposts') }] : []),
      ...(fav && (likes || rp) ? [{ n: saved, l: savedLabel }] : []),
    ]
    const main = likes
      ? { n: likes.count, lead: 'Tu as distribué', word: plural(likes.count, 'cœur.', 'cœurs.') }
      : rp
        ? { n: rp.count, lead: 'Tu as reposté', word: plural(rp.count, 'vidéo.', 'vidéos.') }
        : { n: saved, lead: 'Tu as mis de côté', word: `${savedLabel}.` }
    add({
      id: 'likes',
      theme: THEMES.likes,
      label: [
        likes && `${fmtInt(likes.count)} likes`,
        rp && `${fmtInt(rp.count)} reposts`,
        fav && `${fmtInt(saved)} ${savedLabel}`,
      ]
        .filter(Boolean)
        .join(', '),
      shapes: [
        { t: 'blob', c: 'a', x: 90, y: 10, s: 70, drift: 'float' },
        { t: 'squiggle', c: 'b', x: 18, y: 96, s: 48, r: 8, drift: 'sway' },
      ],
      render: (active, k) => (
        <>
          <Kicker n={k}>Double tap</Kicker>
          <div className="stack">
            <Line i={1} className="line--lead">
              {main.lead}
            </Line>
            <BigNum value={main.n} active={active} i={2} />
            <Big i={3}>{main.word}</Big>
          </div>
          {minis.length > 0 && (
            <dl className="minis rise" style={at(4)}>
              {minis.map((m) => (
                <div key={m.l} className="mini">
                  <dt className="mini__l">{m.l}</dt>
                  <dd className="mini__n display num">
                    <span className="misprint" data-text={fmtInt(m.n)}>
                      {fmtInt(m.n)}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {likes && (
            <div className="tags rise" style={at(5)}>
              <span className="tag" style={{ '--rot': '-2deg' } as CSSProperties}>
                1er like : {fmtDate(likes.first.ts)}
              </span>
              <span className="tag" style={{ '--rot': '1.5deg' } as CSSProperties}>
                Dernier : {fmtDate(likes.last.ts)}
              </span>
            </div>
          )}
        </>
      ),
    })
  }

  if (s.searches && s.searches.top.length) {
    const sr = s.searches
    add({
      id: 'searches',
      theme: THEMES.searches,
      label: `Ta recherche numéro un : ${sr.top[0].value}`,
      shapes: [
        { t: 'ring', c: 'a', x: 92, y: 9, s: 46, drift: 'float' },
        { t: 'halftone', c: 'b', x: 100, y: 101, s: 50, drift: 'spin' },
      ],
      render: (_a, k) => (
        <>
          <Kicker n={k}>Barre de recherche</Kicker>
          <Line i={1} className="line--lead">
            Ce que tu as le plus tapé :
          </Line>
          <ol className="toplist">
            {sr.top.map((t, idx) => (
              <li key={t.value} className="toplist__item rise" style={at(idx + 2)}>
                <span className="toplist__rank display num" aria-hidden="true">
                  {idx + 1}
                </span>
                <span className="toplist__term">{t.value}</span>
                <span className="toplist__count num">
                  {fmtInt(t.count)}
                  <span className="sr-only"> {plural(t.count, 'fois', 'fois')}</span>
                  <span aria-hidden="true">×</span>
                </span>
              </li>
            ))}
          </ol>
          <Line i={8}>
            <strong>{fmtInt(sr.count)}</strong> recherches au total.{' '}
            {sr.count > 300 ? 'L’algo ne te suffit pas.' : 'Tu laisses surtout l’algo faire.'}
          </Line>
        </>
      ),
    })
  }

  if (s.shares) {
    const sh = s.shares
    add({
      id: 'social',
      theme: THEMES.social,
      label: `${fmtInt(sh.count)} vidéos partagées`,
      shapes: [
        { t: 'arch', c: 'a', x: 84, y: 8, s: 70, r: 180 },
        { t: 'zigzag', c: 'b', x: 20, y: 96, s: 46, drift: 'sway' },
      ],
      render: (active, k) => (
        <>
          <Kicker n={k}>Partages</Kicker>
          <div className="stack">
            <Line i={1} className="line--lead">
              Tu as fait tourner
            </Line>
            <BigNum value={sh.count} active={active} i={2} />
            <Big i={3}>{plural(sh.count, 'vidéo.', 'vidéos.')}</Big>
          </div>
          {sh.topMethod && (
            <Line i={4}>
              Le plus souvent <strong>{shareMethodLabel(sh.topMethod.value)}</strong>.
            </Line>
          )}
        </>
      ),
    })
  }

  if (s.comments) {
    const cm = s.comments
    const byLikes = cm.highlightsBy === 'likes'
    add({
      id: 'comments',
      theme: THEMES.comments,
      label: `${fmtInt(cm.count)} commentaires`,
      shapes: [
        { t: 'circle', c: 'a', x: 92, y: 6, s: 44, drift: 'float' },
        { t: 'stripes', c: 'b', x: 6, y: 100, s: 44, r: 20 },
      ],
      render: (active, k) => (
        <>
          <Kicker n={k}>Commentaires</Kicker>
          <div className="stack">
            <Line i={1} className="line--lead">
              Tu as donné ton avis
            </Line>
            <BigNum value={cm.count} active={active} i={2} className="bignum--cap" />
            <Big i={3}>{plural(cm.count, 'fois.', 'fois.')}</Big>
          </div>
          {cm.highlights.length > 0 && (
            <>
              <Line i={4} className="line--lead">
                {byLikes
                  ? `${cm.highlights.length > 1 ? `Tes ${cm.highlights.length} commentaires` : 'Ton commentaire'} les plus likés :`
                  : `${cm.highlights.length > 1 ? `Tes ${cm.highlights.length} derniers commentaires` : 'Ton dernier commentaire'} :`}
              </Line>
              <ol className="quotes">
                {cm.highlights.map((c, idx) => (
                  <li
                    key={idx}
                    className="quote rise"
                    style={
                      { ...at(5 + idx), '--rot': `${[-1.5, 1, -0.5][idx]}deg` } as CSSProperties
                    }
                  >
                    <q className="quote__text">{truncate(c.text, 110)}</q>
                    <span className="quote__meta">
                      {fmtDate(c.ts)}
                      {c.likes !== undefined &&
                        ` · ${fmtInt(c.likes)} ${plural(c.likes, 'like', 'likes')}`}
                    </span>
                  </li>
                ))}
              </ol>
            </>
          )}
        </>
      ),
    })
  }

  const dm = s.dms
  if (dm?.topContact) {
    const top = dm.topContact
    const tk = dm.topTikTokContact
    add({
      id: 'dms',
      theme: THEMES.dms,
      label: `Ta personne préférée en messages : ${top.value}`,
      shapes: [
        { t: 'circle', c: 'a', x: 90, y: 12, s: 56, drift: 'float' },
        { t: 'circle', c: 'b', x: 78, y: 20, s: 30, drift: 'float' },
        { t: 'stripes', c: 'a', x: 8, y: 99, s: 54, r: -15 },
      ],
      render: (active, k) => (
        <>
          <Kicker n={k}>Messages privés</Kicker>
          <div className="stack">
            <Line i={1} className="line--lead">
              Ta personne préférée en DM :
            </Line>
            <Big i={2} className="bigword--handle">{`@${top.value}`}</Big>
            <Line i={3}>
              <strong className="num">
                <CountText value={top.count} active={active} />
              </strong>{' '}
              messages envoyés rien que pour cette personne.
            </Line>
          </div>
          {tk &&
            (tk.value === top.value ? (
              <Line i={4}>
                Et c’est aussi elle qui reçoit le plus de tes TikToks ({fmtInt(tk.count)}). C’est
                sérieux, vous deux.
              </Line>
            ) : (
              <Line i={4}>
                Mais côté TikToks partagés, c’est <strong>@{tk.value}</strong> qui en reçoit le plus
                ({fmtInt(tk.count)}).
              </Line>
            ))}
        </>
      ),
    })
  }

  if (s.following) {
    const f = s.following
    add({
      id: 'following',
      theme: THEMES.following,
      label: `${fmtInt(f.count)} nouveaux abonnements`,
      shapes: [
        { t: 'star', c: 'a', x: 86, y: 14, s: 50, drift: 'spin' },
        { t: 'blob', c: 'b', x: 4, y: 100, s: 60, r: 40, drift: 'float' },
      ],
      render: (active, k) => (
        <>
          <Kicker n={k}>Abonnements</Kicker>
          <div className="stack">
            <Line i={1} className="line--lead">
              Tu t’es abonné·e à
            </Line>
            <BigNum value={f.count} active={active} i={2} />
            <Big i={3}>{plural(f.count, 'nouveau compte.', 'nouveaux comptes.')}</Big>
          </div>
          <Line i={4}>
            {f.count >= 100
              ? 'Ton fil ne s’en est jamais remis.'
              : f.count >= 20
                ? 'De nouvelles têtes dans ton fil.'
                : 'Une sélection triée sur le volet.'}
          </Line>
        </>
      ),
    })
  }

  add({
    id: 'personality',
    theme: THEMES.personality,
    label: `Ta personnalité TikTok : ${s.personality.title}`,
    shapes: [
      { t: 'sun', c: 'b', x: 50, y: 30, s: 120, drift: 'spin' },
      { t: 'halftone', c: 'a', x: 4, y: 100, s: 60 },
      { t: 'squiggle', c: 'a', x: 86, y: 92, s: 40, drift: 'sway' },
    ],
    render: (_a, k) => (
      <>
        <Kicker n={k}>Le verdict</Kicker>
        <div className="stack">
          <Line i={1} className="line--lead">
            Cette année, tu étais…
          </Line>
          <p
            className="persona display stamp-in"
            style={
              {
                ...at(2),
                '--rot': '-3deg',
                // Le mot le plus long doit tenir sur une ligne.
                fontSize: `min(16cqw, ${(190 / longestWord(s.personality.title)).toFixed(1)}cqw)`,
              } as CSSProperties
            }
          >
            <span className="misprint" data-text={s.personality.title}>
              {s.personality.title}
            </span>
          </p>
        </div>
        <Line i={4}>{s.personality.description}</Line>
      </>
    ),
  })

  return slides
}

/** Longueur du mot le plus long, pour dimensionner un titre sans débordement. */
function longestWord(text: string): number {
  return Math.max(6, ...text.split(/\s+/).map((w) => w.length))
}

/** Coupe un texte trop long sur une limite de mot. */
function truncate(text: string, max: number): string {
  const t = text.trim().replace(/\s+/g, ' ')
  if (t.length <= max) return t
  const cut = t.slice(0, max)
  return `${cut.slice(0, cut.lastIndexOf(' ') > max * 0.6 ? cut.lastIndexOf(' ') : max)}…`
}
