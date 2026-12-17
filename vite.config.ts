import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Content-Security-Policy stricte, injectée dans le HTML de production.
 * - connect-src 'none' : aucune requête réseau possible depuis la page
 *   (fetch, XHR, WebSocket, beacon…), donc aucune donnée ne peut sortir.
 * - tout le reste vient uniquement du site lui-même ('self'), aucun CDN.
 * - blob: pour afficher l'image récap générée en local.
 * Non appliquée en dev, où Vite a besoin de scripts inline et d'un WebSocket.
 */
const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "worker-src 'self'",
  "style-src 'self'",
  "img-src 'self' blob:",
  "font-src 'self'",
  "manifest-src 'self'",
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
].join('; ')

function csp(): Plugin {
  return {
    name: 'inject-csp',
    apply: 'build',
    transformIndexHtml: (html) =>
      html.replace(
        '<!-- CSP -->',
        `<meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      ),
  }
}

/** Remplace %SITE_URL% (URL absolue du site, utile pour les balises Open Graph). */
function siteUrl(url: string): Plugin {
  return {
    name: 'site-url',
    transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', url),
  }
}

// En CI (GitHub Actions), BASE_PATH = "/<nom-du-repo>/" et SITE_URL = l'URL Pages complète.
const base = process.env.BASE_PATH ?? '/'
const site = process.env.SITE_URL ?? `http://localhost:4173${base}`
const repo = process.env.GITHUB_REPOSITORY
  ? `https://github.com/${process.env.GITHUB_REPOSITORY}`
  : ''

export default defineConfig({
  base,
  plugins: [react(), csp(), siteUrl(site)],
  define: {
    __REPO_URL__: JSON.stringify(repo),
  },
  build: {
    // Pas d'assets inlinés en data: (la CSP ne les autorise pas).
    assetsInlineLimit: 0,
    // Le polyfill modulepreload utilise fetch, interdit par connect-src 'none'.
    modulePreload: { polyfill: false },
    target: 'es2022',
  },
  worker: {
    format: 'es',
  },
})
