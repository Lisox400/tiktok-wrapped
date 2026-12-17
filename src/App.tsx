import { useEffect, useMemo, useRef, useState } from 'react'
import { generateDemoExport } from './core/demo'
import { parseExport } from './core/parser'
import { availableYears, computeStats } from './core/stats'
import type { ParsedExport } from './core/types'
import { Home } from './ui/Home'
import { LoadError, loadExport, prewarmWorker } from './ui/loadExport'
import { ErrorView, Loading, Ready, type AppErrorCode } from './ui/Screens'
import { Story } from './ui/Story'
import type { LoadStage } from './worker/protocol'

type Loaded = { parsed: ParsedExport; years: number[]; year: number; demo: boolean }

type View =
  | { k: 'home' }
  | { k: 'loading'; progress: number; stage: LoadStage }
  | { k: 'error'; code: AppErrorCode }
  | ({ k: 'ready' | 'story' } & Loaded)

export default function App() {
  // Lien direct vers la démo : …/?demo ouvre le Wrapped avec des données inventées.
  const [view, setView] = useState<View>(() => {
    if (!new URLSearchParams(window.location.search).has('demo')) return { k: 'home' }
    const parsed = parseExport(generateDemoExport())
    const years = availableYears(parsed)
    return { k: 'story', parsed, years, year: years[0], demo: true }
  })
  const cancelRef = useRef<() => void>(() => {})

  useEffect(() => {
    prewarmWorker()
    return () => cancelRef.current()
  }, [])

  // Chaque changement d'écran repart du haut de la page.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [view.k])

  const openParsed = (parsed: ParsedExport, demo: boolean) => {
    const years = availableYears(parsed)
    setView({ k: 'ready', parsed, years, year: years[0], demo })
  }

  const onFile = (file: File) => {
    setView({ k: 'loading', progress: 0, stage: 'read' })
    const job = loadExport(file, (progress, stage) => setView({ k: 'loading', progress, stage }))
    cancelRef.current = job.cancel
    job.promise
      .then((parsed) => openParsed(parsed, false))
      .catch((err: unknown) =>
        setView({ k: 'error', code: err instanceof LoadError ? err.code : 'unknown' }),
      )
      .finally(prewarmWorker)
  }

  const onDemo = () => openParsed(parseExport(generateDemoExport()), true)
  const goHome = () => {
    // Retire ?demo de l'adresse pour qu'un rechargement ramène à l'accueil.
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname)
    setView({ k: 'home' })
  }

  const parsed = view.k === 'story' ? view.parsed : null
  const year = view.k === 'story' ? view.year : null
  const stats = useMemo(
    () => (parsed && year !== null ? computeStats(parsed, year) : null),
    [parsed, year],
  )

  switch (view.k) {
    case 'home':
      return <Home onFile={onFile} onDemo={onDemo} repoUrl={__REPO_URL__} />
    case 'loading':
      return <Loading progress={view.progress} stage={view.stage} />
    case 'error':
      return <ErrorView code={view.code} onRetry={goHome} onDemo={onDemo} />
    case 'ready':
      return (
        <Ready
          parsed={view.parsed}
          years={view.years}
          year={view.year}
          demo={view.demo}
          onYear={(y) => setView({ ...view, year: y })}
          onStart={() => setView({ ...view, k: 'story' })}
          onBack={goHome}
        />
      )
    case 'story':
      return (
        <Story
          stats={stats!}
          years={view.years}
          onPickYear={(y) => setView({ ...view, year: y })}
          onExit={goHome}
        />
      )
  }
}
