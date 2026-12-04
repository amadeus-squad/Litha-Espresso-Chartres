# Historique des versions

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) ; versions selon
[semver](https://semver.org/lang/fr/).

## [1.0.0] - 2026-12-04

Première version publiée sur npm.

### Corrigé

- `rotate-messages` : pas de rotation avec `prefers-reduced-motion`, comme documenté.

### Ajouté

- Option `exit` (`"ready"` par défaut, ou `"instant"`) : en sortie instantanée, la fenêtre
  disparaît dès `finish()` (ou à 100 %), dans la même tâche, sans durée minimale ni animation
  de fin ; le son s'éteint en 60 ms.
- Options `size` (`sm`, `md`, `lg`, variable `--litha-size`), `backdrop` (`none`, `dim`,
  `blur`), `volume` (0–1), `rotateMessages` (messages humoristiques toutes les 2 s) et `texts`
  (remplacement de chaque texte affiché).
- Pourcentage écrit sous la machine en mode déterminé et avec les mouvements réduits.
- Alias : balise `<litha-loader>`, `hide()` (= `close()`), `LithaLoader.track()`
  (= `wrap()`) et `loader.track(operation)`.
- Adaptateurs React (`/react`), Vue (`/vue`) et Angular (`/angular`), points d'entrée séparés,
  `peerDependencies` facultatives.
- Son : café qui coule en bruit rose passe-bande modulé lentement, bulles aléatoires, fondu
  d'entrée de 150 ms ; code du son chargé à la demande (bloc séparé dans le build ESM).
- Pause des animations et du son quand l'onglet est masqué.
- Démo : sortie instantanée avec fondu de la page (120 ms), bouton « Son » dans l'en-tête,
  page « Téléchargement » (progression réelle avec `fetch` et `ReadableStream`), nouveaux
  réglages ; build statique (`npm run build:demo`) et workflow GitHub Pages.
- Tests Playwright (minutage, mouvements réduits, axe-core), size-limit, tests des adaptateurs.
- Types JSX de `<litha-coffee-loader>` et `<litha-loader>` pour React 18 et 19
  (`import type {} from "…/react"`).
- Exemples minimaux React 18, React 19, Vue 3, Angular et Svelte 5 dans `examples/` (hors
  paquet npm).
- Tests : durées nulles, ordre complet des événements, aucun `requestAnimationFrame` ni
  écouteur restant après le retrait du DOM ; couverture (`npm run test:coverage`) ;
  intégration continue (`.github/workflows/ci.yml` : types, build, tests, taille).

### Modifié

- Vert de la machine : `#275A39` (approximation relevée sur une image du logo), texte et
  traits blancs ; aucune teinte menthe ou turquoise.
- Fenêtre sans carte (transparente), machine plus petite (`clamp(120px, 18vmin, 200px)`),
  textes en `rem`.
- Textes en français par défaut : « Chargement » sous la machine (« Loading » en anglais).
- Étiquette du verre : « Litha » (la machine porte le nom complet).

## [0.1.0]

Première version complète, non publiée : Web Component `<litha-coffee-loader>`, classe
`LithaLoader` et `wrap()`, modes déterminé, indéterminé et auto, anti-flash, états prêt et
erreur, accessibilité (dialog natif, annonces, mouvements réduits, thème sombre), boissons
(F16), son Web Audio (F18), builds ESM et IIFE.
