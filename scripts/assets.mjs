/**
 * Génère les visuels statiques à partir du vrai rendu du site (build servi
 * par `npm run preview`) : image Open Graph, icônes PNG, aperçus du README.
 *
 * Usage : CHROME_PATH="C:/…/chrome.exe" node scripts/assets.mjs [url]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import puppeteer from 'puppeteer-core'

const url = process.argv[2] ?? 'http://localhost:4173/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
mkdirSync('docs', { recursive: true })

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, headless: true })
const page = await browser.newPage()

// 1. Image Open Graph 1200×630 : le haut de la page d'accueil.
await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 })
await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
await page.goto(url, { waitUntil: 'networkidle0' })
await page.evaluate(() => document.fonts.ready)
await sleep(600)
await page.screenshot({ path: 'public/og-image.jpg', type: 'jpeg', quality: 88 })

// 2. Icônes PNG à partir du favicon SVG.
const svg = readFileSync('public/favicon.svg', 'utf8')
for (const [size, file] of [
  [32, 'public/favicon-32.png'],
  [180, 'public/apple-touch-icon.png'],
]) {
  await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 })
  await page.setContent(
    `<style>html,body{margin:0;background:#f4efe6}svg{width:${size}px;height:${size}px;display:block}</style>${svg}`,
  )
  await page.screenshot({ path: file, omitBackground: false })
}

// 3. Aperçus du README : écrans mobiles de la démo + image récap.
await page.setViewport({
  width: 375,
  height: 812,
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
})
await page.goto(url, { waitUntil: 'networkidle0' })
await page.evaluate(() => document.fonts.ready)
await sleep(800)
await page.screenshot({ path: 'docs/accueil.png' })
await page.click('.hero__demo')
await page.waitForSelector('.panel__actions .btn')
await page.click('.panel__actions .btn')
await page.waitForSelector('.story')

// Écrans retenus pour le README, dans l'ordre du Wrapped.
const wanted = new Set(['views', 'time', 'rhythm', 'searches', 'personality'])
let n = 0
for (let k = 0; k < 20; k++) {
  await sleep(1800)
  const id = await page.$eval('.slide--in', (el) => el.dataset.slide)
  if (wanted.has(id)) await page.screenshot({ path: `docs/ecran-${++n}.png` })
  if (id === 'summary') {
    await page.waitForSelector('.summary__card img')
    await sleep(800)
    await page.screenshot({ path: `docs/ecran-${++n}.png` })
    // Récupère l'image récap générée par le site, via un canvas (pas de fetch : la CSP l'interdit).
    const dataUrl = await page.$eval('.summary__card img', (img) => {
      const c = document.createElement('canvas')
      c.width = img.naturalWidth
      c.height = img.naturalHeight
      c.getContext('2d').drawImage(img, 0, 0)
      return c.toDataURL('image/png')
    })
    writeFileSync('docs/recap.png', Buffer.from(dataUrl.split(',')[1], 'base64'))
    break
  }
  await page.keyboard.press('ArrowRight')
}

await browser.close()
console.log(`OK : public/og-image.jpg, icônes, docs/accueil.png, ${n} écrans, docs/recap.png`)
