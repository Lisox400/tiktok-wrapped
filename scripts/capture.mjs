/**
 * Captures d'écran de vérification (mobile 375 px + desktop) du build servi
 * par `npm run preview`, avec les données de démo. Signale aussi les erreurs
 * console, les violations CSP et toute requête réseau inattendue.
 *
 * Usage : CHROME_PATH="C:/…/chrome.exe" node scripts/capture.mjs <dossier-sortie> [url]
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import puppeteer from 'puppeteer-core'

const out = process.argv[2] ?? 'captures'
const url = process.argv[3] ?? 'http://localhost:4173/'
const files = process.argv.slice(4) // fichiers à tester au dépôt (optionnel)
mkdirSync(out, { recursive: true })

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH,
  headless: true,
  args: ['--font-render-hinting=none'],
})

const problems = []
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function open(name, viewport) {
  const page = await browser.newPage()
  await page.setViewport(viewport)
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning')
      problems.push(`[${name}] console ${m.type()}: ${m.text()}`)
  })
  page.on('pageerror', (e) => problems.push(`[${name}] pageerror: ${e.message}`))
  page.on('request', (r) => {
    const u = r.url()
    if (!u.startsWith(url) && !u.startsWith('blob:') && !u.startsWith('data:'))
      problems.push(`[${name}] requête hors site : ${u}`)
  })
  await page.goto(url, { waitUntil: 'networkidle0' })
  await page.evaluate(() => document.fonts.ready)
  return page
}

const shot = (page, file, fullPage = false) => page.screenshot({ path: join(out, file), fullPage })

for (const [name, viewport] of [
  ['mobile', { width: 375, height: 812, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
  ['desktop', { width: 1440, height: 900, deviceScaleFactor: 1 }],
]) {
  const page = await open(name, viewport)
  await sleep(1200)
  await shot(page, `${name}-00-home.png`, true)

  // Démo → choix de l'année → Wrapped
  await page.click('.hero__demo')
  await page.waitForSelector('.years')
  await sleep(900)
  await shot(page, `${name}-01-ready.png`)
  await page.click('.panel__actions .btn')
  await page.waitForSelector('.story')
  // Coupe le défilement auto pour capturer chaque écran tranquillement.
  if (
    (await page.$eval('.iconbtn[aria-pressed]', (b) => b.getAttribute('aria-pressed'))) === 'true'
  )
    await page.click('.iconbtn[aria-pressed]')

  let i = 0
  for (;;) {
    await sleep(2300)
    const label = await page.$eval('.slide--in', (el) => el.getAttribute('aria-label') ?? '')
    await shot(page, `${name}-s${String(++i).padStart(2, '0')}.png`)
    const isLast = await page.$('.summary')
    if (isLast) {
      await page.waitForSelector('.summary__card img', { timeout: 15000 })
      await sleep(1200)
      await shot(page, `${name}-s${String(i).padStart(2, '0')}-summary.png`)
      break
    }
    if (i > 20) break
    void label
    await page.keyboard.press('ArrowRight')
  }
  await page.close()
}

// Dépôt de vrais fichiers (erreurs, progression…)
for (const f of files) {
  const page = await open('upload', { width: 375, height: 812, deviceScaleFactor: 2 })
  const input = await page.$('#export-file')
  await input.uploadFile(f)
  await sleep(1500)
  const base = f.split(/[\\/]/).pop()
  await shot(page, `upload-${base}.png`)
  await page.close()
}

await browser.close()
console.log(
  problems.length ? problems.join('\n') : 'Aucune erreur console, aucune requête hors site.',
)
