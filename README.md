# Wrapped TikTok — ton année de scroll, imprimée

Ton récap annuel TikTok façon Wrapped : vidéos vues, heures de scroll, mois record, recherches,
DMs, personnalité TikTok… généré **entièrement dans ton navigateur** à partir de ton export de
données. Rien n'est envoyé nulle part.

**→ [lisox400.github.io/tiktok-wrapped](https://lisox400.github.io/tiktok-wrapped/)**

<p align="center">
  <img src="docs/demo.gif" alt="Animation : défilement des écrans du Wrapped (vidéos vues, temps passé, rythme, recherches, personnalité, récap)" width="300" />
</p>

![Aperçu : page d'accueil et écrans du Wrapped, avec des données de démo](docs/apercu.jpg)

> Projet indépendant, **non affilié à TikTok ni à ByteDance**, ni approuvé par eux. TikTok est
> une marque de ByteDance Ltd. Le logo TikTok n'est pas utilisé.

## Ce que tu découvres

- le nombre de vidéos regardées et une **estimation** du temps passé ;
- ton mois, ton jour de la semaine et ton heure les plus actifs, ton jour record ;
- ta part de vidéos vues entre minuit et 5 h ;
- ta plus longue série de jours consécutifs ;
- tes likes et favoris, ton premier et ton dernier like de l'année ;
- ton top 5 des recherches ;
- tes partages (et ta méthode préférée) et tes commentaires ;
- la personne à qui tu écris le plus en DM, et celle qui reçoit le plus de TikToks ;
- tes nouveaux abonnements ;
- ta **personnalité TikTok** de l'année ;
- une image récap 9:16 à télécharger ou partager en story.

Les écrans dont les données manquent sont simplement sautés. Un bouton **Voir une démo** génère des
données inventées pour essayer sans export.

<p align="center"><img src="docs/recap.jpg" alt="Exemple d'image récap 9:16 générée avec les données de démo" width="280" /></p>

## Obtenir ton export TikTok

1. Dans l'app TikTok : **Profil → ☰ → Paramètres et confidentialité → Compte → Télécharger tes
   données**.
2. Choisis **Toutes les données** et le format **JSON** (le format TXT n'est pas pris en charge),
   puis demande les données.
3. TikTok prépare le fichier (de quelques heures à quelques jours). Télécharge le `.zip` dans
   l'onglet « Télécharger les données », puis dépose-le sur le site. Le `.json` extrait fonctionne
   aussi.

## Confidentialité

Tes données ne quittent jamais ton appareil :

- **Aucun backend.** Le site est 100 % statique. Le fichier est lu localement (`FileReader`, dans
  un Web Worker) et décompressé avec JSZip dans le navigateur.
- **Aucune connexion sortante possible.** La page est servie avec une Content-Security-Policy qui
  contient `connect-src 'none'` : le navigateur bloque tout `fetch`, XHR, WebSocket ou beacon.
- **Aucune ressource externe.** Polices auto-hébergées (`@fontsource`), aucun CDN : toutes les
  ressources viennent du site lui-même (`default-src 'none'`, puis `'self'` uniquement).
- **Aucun pisteur.** Pas d'analytics, pas de cookies, pas de publicité.
- L'image récap est dessinée sur un `<canvas>` local et téléchargée sans passer par un serveur.

### Le vérifier toi-même

- **Onglet Réseau** : ouvre les outils de développement (F12) → Réseau, puis dépose ton export.
  Aucune requête ne part ; seuls les fichiers du site sont chargés à l'ouverture.
- **Mode avion** : ouvre le site, coupe ta connexion, puis dépose ton fichier. Tout fonctionne
  hors ligne (le worker est préchargé à l'ouverture).
- **La CSP** : affiche le code source de la page (`Ctrl+U`) et regarde la balise
  `<meta http-equiv="Content-Security-Policy">` en haut du `<head>`.
- **Le code** : la logique d'analyse est dans [`src/core/`](src/core), sans aucun accès au réseau.

## Lancer en local

Prérequis : Node.js 22 ou plus récent.

```bash
npm install
npm run dev          # serveur de développement (http://localhost:5173)
npm test             # tests Vitest du parseur et des calculs
npm run lint         # ESLint
npm run format       # Prettier
npm run build        # build de production dans dist/ (avec la CSP)
npm run preview      # sert le build (http://localhost:4173)
```

La CSP n'est injectée que dans le build de production : le serveur de dev de Vite a besoin de
scripts inline et d'un WebSocket.

Scripts optionnels, qui pilotent un Chrome installé localement (`puppeteer-core`, sans
téléchargement de navigateur), le build étant servi par `npm run preview` :

```bash
CHROME_PATH="/chemin/vers/chrome" npm run capture -- captures   # captures mobile + desktop, erreurs console, requêtes hors site
CHROME_PATH="/chemin/vers/chrome" npm run assets                # régénère l'image Open Graph, les icônes et les visuels du README
```

## Architecture

```
src/
  core/        logique pure, testée, sans DOM
    parser.ts      parcours récursif du JSON, classement par chemin de clés
    load.ts        extraction du JSON depuis le .zip / .json, erreurs typées
    stats.ts       statistiques annuelles (fuseau local du navigateur)
    personality.ts personnalité TikTok
    demo.ts        générateur de données fictives (déterministe)
  worker/      lecture + parsing hors du thread principal
  ui/          composants React (accueil, stories, récap canvas)
  styles/      direction artistique Riso / fanzine
```

**Parseur robuste.** La structure de l'export change selon les années (`Activity` /
`Your Activity`, `Video Browsing History` / `Watch History`, `Date` / `date`…). Le parseur ne
dépend pas d'un format fixe : il parcourt tout le JSON, repère les tableaux d'objets qui ont un
champ date, et les classe selon le chemin de clés (watch/browsing → vues, like → likes,
favorite → favoris, search → recherches, share → partages, comment → commentaires,
chat/message → DMs, following → abonnements). Les dates de l'export (UTC) sont converties dans le
fuseau local.

**Tests.** `src/core/core.test.ts` couvre l'ancien format (2022) et le format récent (2025), à
partir de fixtures **entièrement fictives** (`src/core/__fixtures__/`). Les tests tournent dans le
fuseau `Europe/Paris` pour vérifier la conversion UTC → heure locale.

## Déploiement

Le workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) lance le lint, les tests
et le build, puis déploie sur GitHub Pages à chaque push sur `main`. Le chemin de base de Vite est
calculé automatiquement à partir du nom du dépôt.

Une seule configuration manuelle : **Settings → Pages → Source : GitHub Actions**.

## Contribuer

Les contributions sont bienvenues. **Ne joins jamais ton vrai export** à une issue ou à une PR :
le `.gitignore` exclut les `*.zip` et `user_data*.json`. Pour un format d'export non reconnu,
décris la structure des clés avec des valeurs inventées.

## Licence

[MIT](LICENSE)
