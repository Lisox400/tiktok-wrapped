/**
 * Lecteur plein écran façon stories : barres de progression, tap gauche/droite,
 * swipe, flèches clavier, appui long pour mettre en pause, défilement auto optionnel.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { WrappedStats } from '../core/stats'
import { buildSlides, type SlideDef } from './slides'
import { Shapes } from './Shapes'
import { THEMES, themeVars } from './theme'
import { Summary } from './Summary'
import { usePrefersReducedMotion } from './usePrefersReducedMotion'
import { Icon } from './Icon'

const SLIDE_MS = 7000
const HOLD_MS = 220
const SWIPE_PX = 50

interface Props {
  stats: WrappedStats
  years: number[]
  onPickYear: (year: number) => void
  onExit: () => void
}

export function Story({ stats, years, onPickYear, onExit }: Props) {
  const reduced = usePrefersReducedMotion()

  const slides = useMemo<SlideDef[]>(() => {
    const list = buildSlides(stats)
    list.push({
      id: 'summary',
      theme: THEMES.summary,
      label: 'Ton récap à partager',
      shapes: [],
      render: () => null, // rendu spécial plus bas
    })
    return list
  }, [stats])

  const [index, setIndex] = useState(0)
  const [leaving, setLeaving] = useState<{ index: number; dir: 1 | -1 } | null>(null)
  const [dir, setDir] = useState<1 | -1>(1)
  const [autoplay, setAutoplay] = useState(!reduced)
  const [held, setHeld] = useState(false)

  const last = slides.length - 1
  const slide = slides[index]
  const rootRef = useRef<HTMLDivElement>(null)
  const fillRef = useRef<HTMLSpanElement>(null)

  const go = useCallback(
    (target: number) => {
      const next = Math.max(0, Math.min(last, target))
      if (next === index) return
      setLeaving({ index, dir: next > index ? 1 : -1 })
      setDir(next > index ? 1 : -1)
      setIndex(next)
    },
    [index, last],
  )
  const next = useCallback(() => go(index + 1), [go, index])
  const prev = useCallback(() => go(index - 1), [go, index])

  // Retire l'écran sortant à la fin de sa transition.
  useEffect(() => {
    if (!leaving) return
    const t = window.setTimeout(() => setLeaving(null), reduced ? 0 : 480)
    return () => window.clearTimeout(t)
  }, [leaving, reduced])

  // Remet le Wrapped au début quand on change d'année.
  const [shownStats, setShownStats] = useState(stats)
  if (shownStats !== stats) {
    setShownStats(stats)
    setIndex(0)
    setLeaving(null)
  }

  // Défilement auto : une boucle rAF qui fait avancer la barre courante
  // sans re-render, et passe à l'écran suivant à la fin.
  const playing = autoplay && !held && index < last
  useEffect(() => {
    const el = fillRef.current
    if (!playing || !el) return
    let elapsed = Number(el.dataset.elapsed ?? 0)
    let prevT = performance.now()
    let raf = 0
    const tick = (t: number) => {
      elapsed += t - prevT
      prevT = t
      el.dataset.elapsed = String(elapsed)
      el.style.transform = `scaleX(${Math.min(1, elapsed / SLIDE_MS)})`
      if (elapsed >= SLIDE_MS) {
        el.dataset.elapsed = '0'
        next()
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, next, index])

  // Clavier
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'SELECT' || tag === 'INPUT') return
      switch (e.key) {
        case 'ArrowRight':
        case 'PageDown':
          e.preventDefault()
          next()
          break
        case 'ArrowLeft':
        case 'PageUp':
          e.preventDefault()
          prev()
          break
        case 'Home':
          go(0)
          break
        case 'End':
          go(last)
          break
        case 'Escape':
          onExit()
          break
        case ' ':
          if (tag === 'BUTTON' || tag === 'A') return
          e.preventDefault()
          setAutoplay((a) => !a)
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, go, last, onExit])

  // Focus sur le lecteur à l'ouverture, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    rootRef.current?.focus()
  }, [])

  // Tap / swipe / appui long
  const pointer = useRef<{ x: number; y: number; timer: number; held: boolean } | null>(null)
  const isInteractive = (t: EventTarget | null) =>
    t instanceof Element && !!t.closest('button, a, select, input, label')

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || isInteractive(e.target)) return
    const p = { x: e.clientX, y: e.clientY, held: false, timer: 0 }
    p.timer = window.setTimeout(() => {
      p.held = true
      setHeld(true)
    }, HOLD_MS)
    pointer.current = p
  }
  const endPointer = (e: React.PointerEvent, cancelled = false) => {
    const p = pointer.current
    if (!p) return
    pointer.current = null
    window.clearTimeout(p.timer)
    setHeld(false)
    if (cancelled || p.held) return
    const dx = e.clientX - p.x
    const dy = e.clientY - p.y
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next()
      else prev()
      return
    }
    if (Math.abs(dx) > 12 || Math.abs(dy) > 12) return
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    if (e.clientX - rect.left < rect.width * 0.3) prev()
    else next()
  }

  const renderSlide = (i: number, state: 'in' | 'out', d: 1 | -1) => {
    const sl = slides[i]
    const dark = sl.theme.fg === 'paper'
    return (
      <section
        key={sl.id}
        data-slide={sl.id}
        className={`slide slide--${state} slide--${d > 0 ? 'fwd' : 'back'}${dark ? ' on-dark' : ''}`}
        style={themeVars(sl.theme) as CSSProperties}
        aria-hidden={state === 'out' ? true : undefined}
        aria-roledescription="écran"
        aria-label={state === 'in' ? `${i + 1} sur ${slides.length} : ${sl.label}` : undefined}
      >
        <Shapes shapes={sl.shapes} animate={state === 'in'} />
        <div className={`slide__body${state === 'in' ? ' animate' : ''}`}>
          {sl.id === 'summary' ? (
            <Summary
              stats={stats}
              years={years}
              onPickYear={onPickYear}
              onReplay={() => go(0)}
              onExit={onExit}
            />
          ) : (
            sl.render(state === 'in')
          )}
        </div>
      </section>
    )
  }

  return (
    <div
      className="story"
      style={themeVars(slide.theme) as CSSProperties}
      ref={rootRef}
      tabIndex={-1}
      role="region"
      aria-roledescription="récit"
      aria-label={`Ton Wrapped ${stats.year}`}
    >
      <p className="sr-only" aria-live="polite">
        {`Écran ${index + 1} sur ${slides.length} : ${slide.label}`}
      </p>

      <button className="story__side story__side--prev" onClick={prev} disabled={index === 0}>
        <Icon name="arrow-left" />
        <span className="sr-only">Écran précédent</span>
      </button>

      <div className={`story__frame${slide.theme.fg === 'paper' ? ' on-dark' : ''}`}>
        <div className="story__chrome">
          <div className="progress" aria-hidden="true">
            {slides.map((s, i) => (
              <span key={s.id} className="progress__seg">
                <span
                  key={i === index ? `cur-${index}` : s.id}
                  ref={i === index ? fillRef : undefined}
                  className="progress__fill"
                  style={{
                    transform: `scaleX(${i < index || (i === index && (!autoplay || i === last)) ? 1 : 0})`,
                  }}
                />
              </span>
            ))}
          </div>
          <div className="story__bar">
            <p className="story__who">
              {stats.userName ? `@${stats.userName} · ` : ''}
              <span className="num">{stats.year}</span>
            </p>
            <div className="story__tools">
              {index < last && (
                <button
                  className="iconbtn"
                  onClick={() => setAutoplay((a) => !a)}
                  aria-pressed={autoplay}
                  title={autoplay ? 'Mettre en pause (Espace)' : 'Défilement automatique (Espace)'}
                >
                  <Icon name={autoplay ? 'pause' : 'play'} />
                  <span className="sr-only">Défilement automatique</span>
                </button>
              )}
              <button className="iconbtn" onClick={onExit} title="Fermer (Échap)">
                <Icon name="close" />
                <span className="sr-only">Fermer le Wrapped</span>
              </button>
            </div>
          </div>
        </div>

        <div
          className={`story__stage${held ? ' is-held' : ''}`}
          onPointerDown={onPointerDown}
          onPointerUp={(e) => endPointer(e)}
          onPointerCancel={(e) => endPointer(e, true)}
          onPointerLeave={(e) => pointer.current && endPointer(e, true)}
          onContextMenu={(e) => e.preventDefault()}
        >
          {leaving && leaving.index !== index && renderSlide(leaving.index, 'out', leaving.dir)}
          {renderSlide(index, 'in', dir)}
        </div>
      </div>

      <button className="story__side story__side--next" onClick={next} disabled={index === last}>
        <Icon name="arrow-right" />
        <span className="sr-only">Écran suivant</span>
      </button>
    </div>
  )
}
