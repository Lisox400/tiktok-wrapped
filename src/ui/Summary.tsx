/** Dernier écran : l'image récap 9:16, générée en local, à télécharger ou partager. */
import { useEffect, useState } from 'react'
import type { WrappedStats } from '../core/stats'
import { canvasToBlob, renderSummary, summaryAlt } from './summaryCanvas'
import { Icon } from './Icon'

interface Props {
  stats: WrappedStats
  years: number[]
  onPickYear: (y: number) => void
  onReplay: () => void
  onExit: () => void
}

/** Libellé du site imprimé en bas de l'image (domaine courant, sans protocole). */
function siteLabel(): string {
  const { host, pathname } = window.location
  return `${host}${pathname}`.replace(/\/$/, '')
}

export function Summary({ stats, years, onPickYear, onReplay, onExit }: Props) {
  const [image, setImage] = useState<{ url: string; blob: Blob } | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let url = ''
    let cancelled = false
    renderSummary(stats, siteLabel())
      .then(canvasToBlob)
      .then((blob) => {
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setImage({ url, blob })
      })
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [stats])

  const fileName = `mon-wrapped-${stats.year}.png`
  const file = image ? new File([image.blob], fileName, { type: 'image/png' }) : null
  const canShare =
    !!file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })

  const share = async () => {
    if (!file) return
    try {
      // Partage natif du téléphone : l'image passe à l'app choisie par l'utilisateur.
      await navigator.share({ files: [file], title: `Mon année ${stats.year}` })
    } catch {
      /* partage annulé */
    }
  }

  const otherYears = years.filter((y) => y !== stats.year)

  return (
    <div className="summary">
      <h2 className="summary__title display rise" style={{ '--i': 0 } as React.CSSProperties}>
        <span className="misprint" data-text="Ton récap">
          Ton récap
        </span>
      </h2>
      <div className="summary__card rise" style={{ '--i': 1 } as React.CSSProperties}>
        {image ? (
          <img src={image.url} alt={summaryAlt(stats)} width={1080} height={1920} />
        ) : (
          <div className="summary__placeholder" role="status">
            {failed ? 'Impossible de générer l’image sur ce navigateur.' : 'On imprime ton récap…'}
          </div>
        )}
      </div>
      <div className="summary__actions rise" style={{ '--i': 2 } as React.CSSProperties}>
        {image && (
          <a className="btn" href={image.url} download={fileName}>
            <Icon name="download" />
            Télécharger en image
          </a>
        )}
        {canShare && (
          <button className="btn btn--ghost" onClick={share}>
            <Icon name="share" />
            Partager
          </button>
        )}
      </div>
      <div className="summary__links rise" style={{ '--i': 3 } as React.CSSProperties}>
        <button className="textbtn" onClick={onReplay}>
          <Icon name="replay" /> Revoir
        </button>
        {otherYears.length > 0 && (
          <label className="textbtn textbtn--select">
            <span>Autre année :</span>
            <select value="" onChange={(e) => e.target.value && onPickYear(Number(e.target.value))}>
              <option value="">choisir</option>
              {otherYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        )}
        <button className="textbtn" onClick={onExit}>
          <Icon name="file" /> Autre fichier
        </button>
      </div>
    </div>
  )
}
