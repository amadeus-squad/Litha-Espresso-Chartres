# Architecture — litha-coffee-loader

> Référence technique : `CLAUDE.md`. Référence fonctionnelle : `docs/cahier-des-charges.md`
> (exigences F1–F19). En cas de contradiction, le cahier des charges l'emporte.
> Paquet publié : `@brahimelghalawi/litha-coffee-loader` (plan B, CLAUDE.md §14). Balise :
> `<litha-coffee-loader>`.

## Vue d'ensemble des couches

```
                 src/index.ts   (entrée publique : ré-exports + enregistrement protégé)
                      │
          ┌───────────┴────────────┐
          ▼                        ▼
      loader/  ───────────────►  view/  ──────────► a11y/
   (LithaLoader, wrap,         (Custom Element,        (ARIA, live-region,
    fenêtre partagée)           rendu, timers, son)      reduced motion)
          │                        │                      │ (type-only)
          └──────────┬─────────────┘                      │
                     ▼                                    ▼
                   core/   (logique pure, temps injecté)  types/  (déclarations seules)
```

| Couche | Rôle | DOM | Timers |
|---|---|---|---|
| `core/` | Logique pure : constantes, progression, machine d'états, textes, boissons. Fonctions du **temps injecté**. | non | non |
| `view/` | Custom Element `<litha-coffee-loader>`, Shadow DOM, `<dialog>`, SVG, CSS, son. **Seule couche qui crée des timers et des `requestAnimationFrame`.** | oui | oui |
| `a11y/` | Attributs ARIA, région live, détection de `prefers-reduced-motion`. | oui | non |
| `loader/` | Classe `LithaLoader` (options objet, callbacks), `wrap()` et fenêtre partagée. | oui | non |
| `types/` | Types publics, déclarations seules. | — | — |

## Rôle de chaque fichier de `src/`

| Fichier | Rôle | Exigences |
|---|---|---|
| `index.ts` | Entrée publique : ré-exporte l'élément, `LithaLoader` et les types ; enregistre `<litha-coffee-loader>` de façon protégée. | F1–F19 |
| `core/constants.ts` | Nom de balise, noms d'événements, valeurs par défaut (`show-delay` 300 ms, `min-duration` 1000 ms, `ready-duration` 1600 ms), τ = 3000 ms, plafond 90 %, fondu `FADE_MS` = 250 ms (0 avec `prefers-reduced-motion`). | F4, F10, F12, F13 |
| `core/progress.ts` | Bornage 0–100, valeurs non numériques ignorées, non-recul dans un même chargement, courbe `90 × (1 − e^(−t/τ))`, passage auto → déterminé sans recul. | F3–F6 |
| `core/scheduler.ts` | Machine d'états `idle → pending → brewing → ready \| error → closing → closed`, anti-flash, calcul de l'heure de fermeture automatique, étapes de la scène. | F7, F8, F10, F11, F14 |
| `core/messages.ts` | Textes par défaut fr/en : message de l'écran LCD et sa version courte, « Chargement » / « Loading », messages tournants (`ROTATING_MESSAGES`), `percentText()`, « Bon café ☕ » et sous-titre, erreur, « Fermer », READY/ERROR, textes ARIA ; faits RSE exportés (`CSR_MESSAGES`) ; `lcdMessage()` (le premier message personnalisé remplace le défaut) et `lcdShort()`. | F7, F11, F12, F15 |
| `core/drinks.ts` | Profils des boissons `espresso`, `long`, `cappuccino` : couches et couleurs du verre (pas le timing). Types définis localement. | F16 |
| `view/element.ts` | Classe `LithaCoffeeLoaderElement` : attributs, propriétés, méthodes, événements, `<dialog>` + `showModal()`, timers, cycle de vie, nettoyage. | F1, F3–F8, F10, F11, F13–F15 |
| `view/template.ts` | Contenu du Shadow DOM : `<dialog>`, titre, scène, message, région live (`.live`, `aria-live="polite"`), bouton « Fermer » ; expose les six `::part()`. | F1, F2, F7, F8, F11 |
| `view/machine.ts` | SVG de la machine et du verre : `viewBox`, `clipPath` statique, café en `translateY`, couches de boisson, vapeur, grains, gouttes. | F2, F16, F19 |
| `view/styles.ts` | CSS : tokens `--litha-*` (clair/sombre), animations `transform`/`opacity`, fondu, `prefers-reduced-motion`, media queries responsive. | F2, F8, F19 |
| `view/sound.ts` | Sons synthétisés par la Web Audio API (déclic, broyage, café qui coule en bruit rose passe-bande modulé, bulles, « ding », « bloop ») : `createSound(volume)` crée l'`AudioContext` à l'affichage seulement si `sound` est présent, jamais à l'import ; la vue appelle `start`, `ready`, `error`, `fade`, `pause` et `close(fadeMs)`. **Chargé à la demande** (`import()` dynamique) : bloc séparé dans le build ESM. Contexte suspendu : silence, sans erreur. | F18 |
| `adapters/react.ts`, `adapters/vue.ts`, `adapters/angular.ts` | Adaptateurs fins, points d'entrée séparés (`/react`, `/vue`, `/angular`), construits par `vite.adapters.config.ts` : un `LithaLoader` lié au cycle de vie du composant. Seuls fichiers de `src/` qui importent un paquet externe : leur framework (`peerDependency` facultative) et le paquet lui-même **par son nom** (jamais une copie du cœur). | §11 |
| `a11y/aria.ts` | `role="progressbar"`, `aria-valuemin`/`aria-valuemax`, `aria-valuenow` et `aria-valuetext` en mode déterminé uniquement, `aria-labelledby`. | F1, F3, F15 |
| `a11y/live-region.ts` | Annonces `aria-live="polite"` : `crossedMilestone()` (plus haut palier franchi, les paliers 25/50/75 % étant passés par la vue depuis `core/constants.ts`) et `announce()` ; la vue annonce les paliers (mode déterminé), l'état prêt et l'état erreur. | F3, F7, F11 |
| `a11y/motion.ts` | Lecture et suivi de `prefers-reduced-motion: reduce`. | F2 |
| `loader/loader.ts` | Classe `LithaLoader` : convertit les options camelCase en attributs, `theme` en variables `--litha-*`, relaie les événements vers les callbacks ; crée et retire son élément. | F9, F12, F13, F15–F18 |
| `loader/shared-window.ts` | Fenêtre partagée par les `wrap()` simultanés : compteur d'opérations, état final, remplacement (`"replaced"`). Reçoit de `LithaLoader.wrap()` une fabrique de fenêtre (aucun import de `loader.ts`, donc pas de cycle). | F9–F11 |
| `types/index.ts` | Types publics : options, attributs, détails d'événements, thème, boissons. | F3–F18 |

## Règles d'import

Vérifiées par `tests/architecture.test.ts`, qui analyse les `import`, `export … from` et
`import()` de chaque fichier (commentaires exclus).

| Fichier ou couche | Peut importer | Interdit |
|---|---|---|
| `src/core/` | **rien** | tout import, y compris entre fichiers de `core/` |
| `src/types/` | **rien** | tout import |
| `src/a11y/` | `types/`, **uniquement avec `import type`** | `core/`, `view/`, `loader/`, tout import de valeur |
| `src/view/` | `view/`, `core/`, `a11y/`, `types/` | `loader/`, `index.ts` |
| `src/loader/` | `loader/`, `view/`, `core/`, `types/` | `a11y/` (directement), `index.ts` |
| `src/index.ts` | tout fichier de `src/` | tout fichier hors de `src/` |
| `src/adapters/` | son framework (`react`, `vue` ou `@angular/core`) et `@brahimelghalawi/litha-coffee-loader` | tout autre import |
| tout le reste de `src/` | — | **tout paquet externe** (zéro dépendance d'exécution) |
| `demo/*.ts` | **`src/index.ts` uniquement** | tout autre fichier de `src/` |
| `package.json` | — | toute entrée dans `dependencies` ; une `peerDependency` doit être facultative (`peerDependenciesMeta`) |

## Règles de `core/`

Règles suivies par `core/` (étape 4), que la vue, `a11y/` et `loader/` doivent respecter :

- **Injection des paramètres** : les fichiers de `core/` ne s'importent pas entre eux.
  `progress.ts` reçoit τ et le plafond, `scheduler.ts` reçoit les délais et la durée du
  fondu ; la vue les lit dans `constants.ts`. Les unions (états, raisons, événements,
  modes, langues, boissons) sont redéclarées localement ; `tests/core/constants.test.ts`
  vérifie qu'elles restent identiques à `constants.ts`.
- **Temps injecté** : aucune fonction de `core/` ne lit l'heure ; la vue passe `now` (ms) et
  envoie `{ type: "tick" }` au scheduler à chaque échéance qu'il renvoie.
- **`setProgress` en mode `"indeterminate"`** : ignoré ; seul `finish()` complète le verre.
- **Mode auto** : le premier `setProgress` **numérique** fait passer en mode déterminé, même
  si sa valeur est inférieure au niveau atteint ; le niveau reste alors au maximum atteint.
- **Valeur égale** à la valeur actuelle : acceptée, mais sans changement, donc sans
  `litha-progress`.
- **`min-duration`** ne s'applique qu'à la fermeture automatique (`max(…)`) ; les fermetures
  explicites (`close()`, bouton « Fermer », Échap) sont immédiates.
- **Pourcentage entier** en mode indéterminé ou auto : `Math.floor` (100 jamais affiché
  avant `finish()`) ; `aria-valuetext` et les annonces arrondissent au plus proche.
- **Message de l'écran LCD** : un seul ; le premier message personnalisé non vide remplace
  le message par défaut ; avec `defaultMessages: false` et sans message personnalisé, aucun
  message (pourcentage seul). La séquence (1 s de pourcentage, défilement unique) est minutée
  par la vue.
- **Fondu** : `FADE_MS` = 250 ms ; la vue passe 0 avec `prefers-reduced-motion`.

## Compatibilité SSR

L'import du paquet ne doit jamais lever d'erreur sans DOM (Node, rendu serveur de Next.js,
Nuxt, Angular Universal…) :

- aucun accès à `window`, `document`, `customElements`, `HTMLElement`, `matchMedia` ou
  `AudioContext` **au niveau module** ; ces API ne sont utilisées que dans les méthodes et
  les callbacks du cycle de vie de l'élément, donc uniquement dans un navigateur ;
- la classe de l'élément étend `HTMLElement`, qui n'existe pas côté serveur : sa définition
  doit être retardée ou protégée pour que l'évaluation du module réussisse sans DOM ;
- enregistrement protégé dans `src/index.ts` :

```ts
if (typeof customElements !== "undefined" && !customElements.get("litha-coffee-loader")) {
  customElements.define("litha-coffee-loader", LithaCoffeeLoaderElement);
}
```

Vérifié par `tests/ssr.test.ts` (environnement node, sans DOM).

### Pourquoi `"sideEffects"` liste les fichiers d'entrée

`import "@brahimelghalawi/litha-coffee-loader"` **enregistre la balise** : c'est un effet de
bord voulu. Avec `"sideEffects": false`, un bundler peut supprimer un import sans
spécificateur nommé, et `<litha-coffee-loader>` ne serait jamais défini. `package.json`
déclare donc :

```json
"sideEffects": ["./dist/litha-coffee-loader.js", "./dist/litha-coffee-loader.iife.js"]
```

L'ESM tenant en un seul fichier, cette déclaration n'empêche que la suppression complète
du module ; le tree-shaking des exports non utilisés à l'intérieur reste possible.

## Machine d'états et gestion du temps

`core/scheduler.ts` est une fonction pure du temps injecté : la vue lui fournit l'heure
courante et programme les timers qu'il indique. Aucun timer dans `core/`.

```
idle → pending → brewing → ready | error → closing → closed
pending → closed                    fin avant show-delay : rien ne s'affiche ("early" ou "api")
brewing → closing                   close(), ou Échap avec dismissible
ready | error | closing → brewing   show() ou wrap() : remplacement ("replaced"), sans show-delay
```

`closed` se comporte comme `idle` : `show()` y démarre un nouveau chargement.

| Transition | Déclencheur | Événements émis (dans l'ordre) | Effets |
|---|---|---|---|
| `idle` \| `closed` → `pending` | `show()`, ajout de l'attribut `open`, ou premier `wrap()` | aucun | Progression remise à 0 ; le délai `show-delay` démarre. |
| `pending` → `brewing` | `show-delay` écoulé | `litha-show` | `dialog.showModal()` ; attribut `open` présent ; démarrage de la scène et de la séquence de l'écran LCD. |
| `pending` → `closed` | `finish()` avant `show-delay` | `litha-ready`, puis `litha-close` `{ reason: "early" }` | Rien ne s'affiche ; **jamais** de `litha-show`. |
| `pending` → `closed` | `fail(message?)` avant `show-delay` | `litha-error` `{ error }`, puis `litha-close` `{ reason: "early" }` | Rien ne s'affiche ; **jamais** de `litha-show`. |
| `pending` → `closed` | `close()` (ou retrait de `open`) avant `show-delay` | `litha-close` `{ reason: "api" }` | Rien ne s'affiche ; **jamais** de `litha-show`. |
| `brewing` → `ready` | `finish()`, ou progression à 100 en mode déterminé | `litha-progress` `{ progress: 100 }` si la valeur affichée change, puis `litha-ready` | Verre plein, « Bon café ☕ », célébration discrète ; annonce live ; bouton « Fermer » focalisé si `auto-close` est absent. |
| `brewing` → `error` | `fail(message?)`, ou fin de la dernière opération de `wrap()` avec au moins un échec | `litha-error` `{ error }` | Message d'erreur bienveillant ; annonce live ; bouton « Fermer » focalisé si `auto-close` est absent. |
| `brewing` → `closing` | `close()` (ou retrait de `open`) | — | **Fondu immédiat**, sans état prêt. Raison retenue : `"api"`. |
| `brewing` → `closing` | Échap avec `dismissible` | `litha-cancel` | Fondu ; l'opération surveillée par `wrap()` n'est **pas** interrompue. Raison retenue : `"cancel"`. |
| `ready` \| `error` → `closing` | `auto-close`, à `max(visible + min-duration, final + ready-duration)` | — | Fondu. Raison retenue : `"auto"`. |
| `ready` \| `error` → `closing` | Bouton « Fermer », ou Échap (autorisé à l'état final) | — | Fondu. Raison retenue : `"user"`. |
| `ready` \| `error` → `closing` | `close()` (ou retrait de `open`) | — | Fondu. Raison retenue : `"api"`. |
| `ready` \| `error` \| `closing` → `brewing` | `show()` ou `wrap()` (remplacement) | `litha-close` `{ reason: "replaced" }` **immédiatement**, puis `litha-show` | Le chargement en cours se termine (fondu éventuel annulé) ; un nouveau chargement démarre aussitôt à 0, **sans** `show-delay`. La fenêtre reste affichée et l'élément n'est pas retiré. |
| `closing` → `closed` | Fin du fondu d'opacité | `litha-close` `{ reason }` (raison retenue à l'entrée dans `closing`) | `dialog.close()` (le navigateur restaure le focus) ; attribut `open` retiré ; nettoyage complet ; `LithaLoader` retire l'élément qu'il a créé. |
| tout état → (élément retiré) | `disconnectedCallback` | **aucun** | Nettoyage complet (voir ci-dessous). |

### Raisons de fermeture (`litha-close`)

Type : `LithaCloseReason = "auto" | "user" | "cancel" | "api" | "replaced" | "early"`.

| `reason` | Cas |
|---|---|
| `"auto"` | Fermeture automatique (`auto-close`). |
| `"user"` | Bouton « Fermer », ou Échap à l'état final. |
| `"cancel"` | Échap pendant le chargement, avec `dismissible`. |
| `"api"` | Appel de `close()` (ou retrait de l'attribut `open`), y compris avant `show-delay`. |
| `"replaced"` | Un nouveau chargement a remplacé celui-ci (`show()` ou `wrap()` pendant l'état final ou la fermeture). |
| `"early"` | `finish()` ou `fail()` avant `show-delay` : rien n'a été affiché. |

Si un remplacement survient pendant le fondu, la raison émise est `"replaced"` : un
chargement n'émet qu'un seul `litha-close`. Avec `LithaLoader`, la même raison est transmise
au callback `onClose(reason)`, comme `onError(error)` reçoit `detail.error`.

### Règles complémentaires

- `show()` pendant `pending` ou `brewing` : **sans effet**. `wrap()` pendant `pending` ou
  `brewing` : l'opération rejoint le chargement en cours.
- Chaque chargement affiché émet exactement **un** `litha-show` et **un** `litha-close`. Un
  chargement terminé avant `show-delay` émet un seul `litha-close` (`"early"` ou `"api"`).
- Le retrait de l'élément du DOM n'émet aucun événement.
- `litha-progress` : en mode déterminé, à chaque valeur acceptée ; en mode indéterminé ou
  auto, seulement quand le pourcentage entier affiché change, au plus une fois par image.
- Mode indéterminé : la progression affichée suit `90 × (1 − e^(−t/τ))`, plafonnée à 90 %
  tant que `finish()` n'est pas appelé.

## Cycle de vie du Web Component

| Étape | Ce qui se passe |
|---|---|
| `constructor` | `attachShadow({ mode: "open" })`, insertion du template et des styles. Aucun timer, aucun listener global. |
| `connectedCallback` | Ajout des listeners : événement `cancel` du `<dialog>` (Échap), clic du bouton « Fermer », changement de `prefers-reduced-motion`. Application de `lang` au contenu du Shadow DOM. |
| `attributeChangedCallback` | Attributs observés : `progress`, `mode`, `open`, `show-delay`, `min-duration`, `ready-duration`, `auto-close`, `dismissible`, `lang`, `drink`, `sound`. `progress` suit les règles de `setProgress(n)` (bornage, non-recul, valeurs non numériques ignorées) ; `lang` met à jour les textes ; `drink` change les couches du verre. `open` : l'ajouter appelle `show()`, le retirer appelle `close()` ; quand le composant pose ou retire lui-même `open` pour refléter la visibilité (de `brewing` à `closed`), il ne relance ni `show()` ni `close()`. |
| `disconnectedCallback` | **Nettoyage complet**, à n'importe quel moment du chargement (voir ci-dessous). **Aucun événement émis.** Les promesses de `wrap()` avec `waitForClose: true` liées à cet élément cessent d'attendre la fermeture. |

L'élément **ne se retire jamais lui-même du DOM**. C'est `LithaLoader` (et donc `wrap()`)
qui retire l'élément qu'il a créé, après `litha-close`, sauf avec `reason: "replaced"` : le
nouveau chargement réutilise alors la même fenêtre.

### Nettoyage

Exécuté à la fermeture (`closing` → `closed`) **et** dans `disconnectedCallback` :

- `clearTimeout` / `clearInterval` de tous les timers (show-delay, fermeture automatique,
  séquence de l'écran LCD, détails de la scène) ;
- annulation de l'animation de défilement de l'écran LCD (Web Animations API) ;
- `cancelAnimationFrame` de la boucle d'animation de la progression ;
- retrait de tous les listeners (`<dialog>`, bouton, `matchMedia`) ;
- arrêt de tous les nœuds audio et fermeture de l'`AudioContext` s'il a été créé (`sound`),
  aussi au remplacement d'un chargement ;
- fermeture du `<dialog>` s'il est encore ouvert.

Aucun timer, `requestAnimationFrame` ni listener ne doit subsister après la fermeture.

## Fenêtre partagée de `LithaLoader.wrap()`

Implémentée dans `loader/shared-window.ts`. Il n'y a **jamais deux fenêtres visibles**.

- **État partagé** (au niveau module, sans accès au DOM à l'import) : la fenêtre courante
  (`LithaLoader` ou rien), un **compteur d'opérations en cours**, la **première erreur**
  rencontrée et les options du chargement en cours.
- **Appel de `wrap(promise, options?)`** :
  1. aucune fenêtre : une fenêtre est créée avec les options de **cet** appel, puis `show()`
     est appelé (avec `show-delay`) ;
  2. fenêtre en `pending` ou `brewing` : l'opération **rejoint** le chargement en cours ; les
     options de cet appel sont **ignorées**, sauf `waitForClose` ;
  3. fenêtre en `ready`, `error` ou `closing` : **remplacement** ; le chargement en cours se
     termine par `litha-close` `{ reason: "replaced" }`, puis un nouveau chargement démarre
     aussitôt à 0, **sans** `show-delay`, avec les options de cet appel, et émet
     `litha-show` ; la fenêtre reste affichée ;
  4. le compteur est incrémenté.
- **Fin d'une opération** : le compteur est décrémenté ; le **premier** rejet est mémorisé.
  Quand le compteur revient à **0** (dernière opération terminée) : état erreur avec la
  première erreur (`detail.error`, `onError`) si au moins une opération a échoué, sinon
  `finish()`. L'état erreur affiche le message d'erreur par défaut.
- **Promesse retournée** : chaque promesse se règle avec **son propre** résultat ou **sa
  propre** erreur :
  - par défaut, **dès la fin de son opération** ; la fenêtre termine son animation
    par-dessus la page ;
  - avec `waitForClose: true` (**propre à chaque appel**), après le `litha-close` de son
    chargement, quelle que soit la raison ;
  - si l'élément est retiré du DOM, l'attente de la fermeture prend fin : la promesse se
    règle dès que son opération est terminée.
- **Fin de vie** : à `litha-close` (raison autre que `"replaced"`), `LithaLoader` retire
  l'élément et l'état partagé est remis à zéro. Si l'élément est retiré du DOM par un tiers,
  aucun événement n'est émis, l'état partagé est remis à zéro, les opérations en cours ne
  pilotent plus aucune fenêtre et un `wrap()` suivant en crée une nouvelle.
- `loader/` ne crée aucun timer : il réagit aux événements de l'élément.
- **Lien interne vue → loader** : `view/element.ts` exporte un symbole `INTERNAL` (non
  exporté par `src/index.ts`) qui donne à `loader/` le statut de la machine d'états (pour
  choisir entre rejoindre, remplacer ou créer), un échec avec une raison quelconque (message
  par défaut affiché, raison dans `detail.error`) et un avis de retrait du DOM, qui n'est pas
  un événement DOM.
- Si toutes les opérations se terminent avant `show-delay`, rien ne s'affiche
  (`litha-close` `{ reason: "early" }`).

## Build et sorties

| Sortie | Fichier | Usage |
|---|---|---|
| ESM | `dist/litha-coffee-loader.js` | `import` depuis npm ou un CDN ESM |
| IIFE | `dist/litha-coffee-loader.iife.js` | `<script>` via CDN ; global `LithaCoffeeLoader` |
| Son (ESM) | `dist/litha-sound.js` | bloc chargé par `import()` au premier affichage avec `sound` (inclus dans l'IIFE) |
| Adaptateurs | `dist/react.js`, `dist/vue.js`, `dist/angular.js` | exports `./react`, `./vue`, `./angular` |
| Déclarations | `dist/index.d.ts` et `dist/**/*.d.ts` | types TypeScript |

- `vite build` (mode bibliothèque, minifié, cible ES2022, aucun polyfill ; les membres privés
  sont des champs `#x`, renommés par le minifieur ; un petit greffon retire les retours à la
  ligne restés dans les gabarits), puis `vite build -c vite.adapters.config.ts` (adaptateurs,
  framework et paquet externes), puis `tsc -p tsconfig.build.json` (`emitDeclarationOnly`).
- `npm run size` : budget gzip par bundle, **10 Ko visé, 15 Ko maximum** (Kio).
  `npm run size-limit` : mêmes fichiers avec size-limit (`.size-limit.json`), dont l'objectif
  de 10 Ko pour le cœur ESM sans son, **non atteint** (13,5 Kio, soit 13,9 kB).
- `npm run build:demo` : site de démonstration statique dans `demo-dist/` (chemins relatifs,
  pour GitHub Pages ; `.github/workflows/pages.yml`).

## Tests

**Choix : Vitest + happy-dom.** Vitest partage la configuration de Vite (mêmes alias, même
TypeScript, aucun outil de plus). happy-dom implémente `<dialog>`, `showModal()`, le Shadow DOM
et les éléments personnalisés ; jsdom est exclu, car il n'implémente pas
`HTMLDialogElement.showModal()`.

| Projet Vitest | Environnement | Fichiers |
|---|---|---|
| `dom` | happy-dom | `tests/view/`, `tests/loader/`, `tests/a11y/`, `tests/adapters/` |
| `node` | node (sans DOM) | `tests/core/`, `tests/ssr.test.ts`, `tests/architecture.test.ts` |

Les deux projets héritent de la configuration racine (`extends: true`) : l'alias
`@brahimelghalawi/litha-coffee-loader` → `src/index.ts` fait tester les adaptateurs sur les
sources, sans dépendre de `dist/`.

- **Temps injecté** : `core/` (progression, machine d'états) se teste sans aucun timer, en
  passant l'instant à chaque appel (`reduce(state, action, now, config)`), y compris les
  durées nulles.
- **Faux timers** : la vue se teste avec `vi.useFakeTimers()` (`setTimeout`, `setInterval`,
  `performance`, `requestAnimationFrame`, `Date`). Le nettoyage est vérifié à chaque retrait du
  DOM : `vi.getTimerCount() === 0`, aucune image `requestAnimationFrame` en attente et aucun
  écouteur restant sur `document` ou `window` (espions sur `add`/`removeEventListener`).
- **Couverture** : `npm run test:coverage` (v8, `src/` hors `src/types/`). Au 4 décembre 2026 :
  97,7 % des lignes, 95,4 % des instructions, 85,9 % des branches, 94,1 % des fonctions.
- **Limites de happy-dom** : il ne déplace pas le focus dans le `<dialog>` et ne rend pas la
  page inerte. Le placement et la restauration du focus et l'inertie sont donc vérifiés par
  Playwright dans Chromium (`e2e/a11y.spec.ts`), et à la main dans Firefox et Safari.

Playwright (`npm run test:e2e`, `e2e/`), sur la démo construite et servie par `vite preview`
(Chromium) : écart entre l'arrivée de la page et le retrait du loader (≤ 16 ms, même image),
absence d'affichage sous `show-delay`, disparition immédiate à 100 %, mouvements réduits
(ni filet ni vapeur, aucune animation, pourcentage en texte), axe-core (WCAG 2.1 A/AA) avec
la fenêtre ouverte, page inerte et focus restauré.

Intégration continue (`.github/workflows/ci.yml`) : à chaque push et pull request, `npm ci`,
vérification des types, `npm run build`, `npm test` et `npm run size`.

## Exemples et typage des frameworks

- `examples/` (hors paquet npm : absent du champ `files`) : projets Vite minimaux React 18
  (`ref`), React 19, Vue 3, Angular (JIT, plus `npm run check` en AOT avec `strictTemplates`) et
  Svelte 5, en plus de `plain-html/`. Ils dépendent du dépôt local (`file:../..`) tant que le
  paquet n'est pas publié.
- **Typage** : `dist/index.d.ts` déclare les balises dans `HTMLElementTagNameMap` et leurs
  événements dans `HTMLElementEventMap` (Angular, `document.createElement`, `querySelector`).
  Les types JSX (`React.JSX.IntrinsicElements`) sont dans les déclarations de `/react` : un
  projet React les active par `import type {} from "@brahimelghalawi/litha-coffee-loader/react"`.
  Les mettre dans l'entrée principale casserait la vérification des types des projets sans
  React (augmentation d'un module `react` introuvable).
