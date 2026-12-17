/**
 * Génère l'image récap 9:16 (1080×1920) entièrement en local, sur un canvas.
 * Même direction artistique que le site : papier, encres en multiply, grain.
 */
import type { WrappedStats } from '../core/stats'
import { fmtInt, monthName } from './format'
import { INK } from './theme'

const W = 1080
const H = 1920
const DISPLAY = '"Bricolage Grotesque Variable", "Arial Narrow", sans-serif'
const BODY = '"Inter Tight Variable", system-ui, sans-serif'

/** PRNG déterministe pour le grain et les formes. */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface SummaryItem {
  label: string
  value: string
}

/** Sélection des chiffres affichés sur l'image (6 au maximum). */
export function summaryItems(s: WrappedStats): SummaryItem[] {
  const items: SummaryItem[] = []
  const v = s.views
  if (v && v.estimatedMinutes >= 60)
    items.push({ label: 'heures (environ)', value: fmtInt(v.estimatedMinutes / 60) })
  else if (v && v.estimatedMinutes > 0)
    items.push({ label: 'minutes (environ)', value: fmtInt(v.estimatedMinutes) })
  if (s.likes) items.push({ label: 'likes', value: fmtInt(s.likes.count) })
  if (s.reposts) items.push({ label: 'reposts', value: fmtInt(s.reposts.count) })
  if (v && v.longestStreak.days >= 2)
    items.push({ label: 'jours d’affilée', value: fmtInt(v.longestStreak.days) })
  if (v) items.push({ label: 'mois record', value: monthName(v.topMonth.value) })
  if (v) items.push({ label: 'heure de pointe', value: `${v.topHour.value} h` })
  if (s.shares) items.push({ label: 'partages', value: fmtInt(s.shares.count) })
  if (s.following) items.push({ label: 'abonnements', value: fmtInt(s.following.count) })
  if (s.comments) items.push({ label: 'commentaires', value: fmtInt(s.comments.count) })
  return items.slice(0, 6)
}

/** Texte alternatif décrivant l'image. */
export function summaryAlt(s: WrappedStats): string {
  const parts = [`Récap TikTok ${s.year}`]
  if (s.views) parts.push(`${fmtInt(s.views.count)} vidéos vues`)
  for (const it of summaryItems(s)) parts.push(`${it.label} : ${it.value}`)
  if (s.searches?.top[0]) parts.push(`recherche numéro un : ${s.searches.top[0].value}`)
  parts.push(`personnalité : ${s.personality.title}`)
  return parts.join(', ') + '.'
}

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  start: number,
  weight = 800,
  family = DISPLAY,
): number {
  let size = start
  do {
    ctx.font = `${weight} ${size}px ${family}`
    if (ctx.measureText(text).width <= maxWidth) break
    size -= 4
  } while (size > 20)
  return size
}

/** Texte avec défaut de calage : seconde encre décalée, en multiply. */
function misprint(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  ink: string,
  shadow: string,
) {
  const off = Math.max(3, size * 0.04)
  ctx.save()
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = shadow
  ctx.fillText(text, x + off, y + off * 0.8)
  ctx.restore()
  ctx.fillStyle = ink
  ctx.fillText(text, x, y)
}

export async function renderSummary(
  s: WrappedStats,
  siteLabel: string,
): Promise<HTMLCanvasElement> {
  // S'assure que les polices auto-hébergées sont prêtes avant de dessiner.
  await Promise.all([
    document.fonts.load(`800 100px "Bricolage Grotesque Variable"`),
    document.fonts.load(`500 40px "Inter Tight Variable"`),
    document.fonts.load(`700 40px "Inter Tight Variable"`),
  ]).catch(() => {})

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const rand = rng(s.year * 31 + (s.views?.count ?? 7))
  if ('fontStretch' in ctx) (ctx as { fontStretch: string }).fontStretch = 'condensed'

  // Papier
  ctx.fillStyle = INK.paper
  ctx.fillRect(0, 0, W, H)

  // Formes en multiply
  ctx.save()
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = INK.pink
  ctx.beginPath()
  ctx.arc(W - 120, 260, 340, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = INK.yellow
  ctx.beginPath()
  ctx.arc(W - 330, 120, 220, 0, Math.PI * 2)
  ctx.fill()
  // Demi-lune bleue en bas
  ctx.fillStyle = INK.blue
  ctx.beginPath()
  ctx.arc(160, H + 40, 420, Math.PI, 0)
  ctx.fill()
  // Trame de points
  ctx.fillStyle = INK.green
  for (let y = H - 520; y < H - 40; y += 26) {
    for (let x = W - 420; x < W - 20; x += 26) {
      const d = Math.hypot(x - (W - 220), y - (H - 280))
      if (d < 230) {
        ctx.beginPath()
        ctx.arc(x, y, 8 * (1 - d / 300), 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  ctx.restore()

  const M = 84
  ctx.textBaseline = 'alphabetic'

  // En-tête
  ctx.fillStyle = INK.ink
  ctx.font = `700 34px ${BODY}`
  ctx.fillText(`N°${s.year} — ÉDITION ANNUELLE`, M, 120)
  if (s.userName) {
    ctx.font = `500 38px ${BODY}`
    ctx.fillText(`@${s.userName}`, M, 172)
  }

  // Titre
  let y = 420
  const titleSize = 150
  ctx.font = `800 ${titleSize}px ${DISPLAY}`
  misprint(ctx, 'Mon année', M, y, titleSize, INK.ink, INK.pink)
  y += 150
  misprint(ctx, 'TikTok', M, y, titleSize, INK.ink, INK.pink)

  // Chiffre principal
  if (s.views) {
    y += 260
    const big = fmtInt(s.views.count)
    const size = fitFont(ctx, big, W - 2 * M, 280)
    misprint(ctx, big, M, y, size, INK.ink, INK.blue)
    y += 70
    ctx.font = `700 48px ${BODY}`
    ctx.fillStyle = INK.ink
    ctx.fillText('vidéos regardées', M, y)
  }

  // Grille de chiffres
  const items = summaryItems(s)
  const colW = (W - 2 * M) / 2
  y += 110
  items.forEach((it, idx) => {
    const cx = M + (idx % 2) * colW
    const cy = y + Math.floor(idx / 2) * 170
    fitFont(ctx, it.value, colW - 30, 96) // règle ctx.font à la bonne taille
    ctx.fillStyle = INK.ink
    ctx.fillText(it.value, cx, cy)
    ctx.font = `600 32px ${BODY}`
    ctx.fillText(it.label, cx, cy + 46)
  })
  y += Math.ceil(items.length / 2) * 170

  // Recherche n°1
  if (s.searches?.top[0]) {
    ctx.font = `600 32px ${BODY}`
    ctx.fillStyle = INK.ink
    ctx.fillText('recherche n°1', M, y + 10)
    const term = `« ${s.searches.top[0].value} »`
    const size = fitFont(ctx, term, W - 2 * M, 64, 700, BODY)
    ctx.font = `700 ${size}px ${BODY}`
    ctx.fillText(term, M, y + 80)
    y += 150
  }

  // Personnalité, en tampon incliné
  const persona = s.personality.title
  ctx.save()
  const py = Math.max(y + 140, H - 330)
  ctx.translate(M, py)
  ctx.rotate(-0.04)
  const pSize = fitFont(ctx, persona, W - 2 * M - 60, 120)
  ctx.font = `800 ${pSize}px ${DISPLAY}`
  const pw = ctx.measureText(persona).width
  ctx.fillStyle = INK.ink
  ctx.fillRect(-24, -pSize * 0.95, pw + 48, pSize * 1.2)
  misprint(ctx, persona, 0, 0, pSize, INK.yellow, INK.pink)
  ctx.restore()
  ctx.font = `600 32px ${BODY}`
  ctx.fillStyle = INK.ink
  ctx.fillText('personnalité de l’année', M, py - pSize - 10)

  // Pied
  ctx.font = `500 28px ${BODY}`
  ctx.fillStyle = INK.paper
  ctx.fillText(siteLabel, M, H - 64)

  // Grain d'impression
  const img = ctx.getImageData(0, 0, W, H)
  const px = img.data
  for (let i = 0; i < px.length; i += 4) {
    const n = (rand() - 0.5) * 26
    px[i] += n
    px[i + 1] += n
    px[i + 2] += n
  }
  ctx.putImageData(img, 0, 0)
  return canvas
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/png'),
  )
}
