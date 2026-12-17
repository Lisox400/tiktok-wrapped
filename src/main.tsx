import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Polices auto-hébergées (bundlées par Vite, aucun CDN).
import '@fontsource-variable/bricolage-grotesque/standard.css'
import '@fontsource-variable/inter-tight/index.css'
import './styles/global.css'
import './styles/story.css'
import './styles/home.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
