# CLAUDE.md — litha-coffee-loader

> **La référence fonctionnelle est `docs/cahier-des-charges.md`. CLAUDE.md est la
> référence technique. En cas de contradiction, le cahier des charges l'emporte.**
> Les deux documents utilisent la même numérotation (F1–F19) et les mêmes valeurs.

## Objectif officiel du défi

> Le résultat final doit être une bibliothèque JavaScript professionnelle permettant à n'importe quel développeur d'intégrer facilement un indicateur de chargement animé représentant une machine à café Litha Espresso dans son application web.
>
> L'expérience utilisateur doit être au centre de la réalisation : une animation esthétique, fluide, réaliste, légère et agréable, qui transforme un simple temps d'attente en un moment convivial autour du café.
>
> Le projet doit donc réunir trois dimensions essentielles :
>
> Design et UX/UI : une expérience visuelle originale et soignée.
>
> Développement technique : une bibliothèque JavaScript autonome, réutilisable et performante.
>
> Distribution et documentation : un paquet npm public, une démonstration accessible et une documentation complète.

**Chaque étape doit servir ces trois dimensions** (correspondance avec les exigences :
`docs/cahier-des-charges.md` §0 ; critères d'acceptation : §17).

Bibliothèque NPM réalisée pour le défi **« Litha Coffee Loading »** (Nuit de l'Info 2026,
thème : ergonomie, UX/UI, animation web). Toute contribution doit respecter les règles
ci-dessous. Le détail se trouve dans `docs/`.

## 1. Concept

Un loader en forme de **machine à café Litha Espresso** remplit progressivement un **verre**
de café dans une **fenêtre modale** (`<dialog>`). À la fin, l'état « Bon café ☕ » s'affiche
(ou l'état « erreur » en cas d'échec), puis la fenêtre se ferme automatiquement ou via un
bouton. Le paquet est distribué sur npm et via CDN, sous licence **MIT**, avec des versions
numérotées selon **semver**.

Deux API sont proposées, l'une au-dessus de l'autre :
- **Web Component** `<litha-coffee-loader>` : la brique de base (attributs et événements DOM).
- **Classe `LithaLoader`** : options en objet, callbacks et méthode statique
  `LithaLoader.wrap(promise)`. Elle crée et pilote un `<litha-coffee-loader>`.

## 2. Architecture (règles non négociables)

- **TypeScript** compilé en JS vanilla.
- **Zéro dépendance d'exécution** : `dependencies` reste vide dans `package.json`.
  Seules les `devDependencies` (build, tests, lint) sont autorisées.
- **Shadow DOM** (`mode: "open"`) : styles totalement isolés.
- **Personnalisation** via :
  - les CSS custom properties préfixées `--litha-*` ;
  - les `::part()` exposés sur les éléments clés : `dialog`, `machine`, `glass`, `coffee`,
    `message`, `close-button` ;
  - l'option JS `theme` (objet), convertie en variables `--litha-*` sur l'hôte.
- **Compatible SSR** :
  - aucun accès à `window`, `document`, `customElements` au niveau module (import) ;
  - enregistrement protégé :
    `if (typeof customElements !== "undefined" && !customElements.get("litha-coffee-loader")) { … }`.
- **Événements DOM** : `CustomEvent` avec `bubbles: true` et `composed: true`.
- **Scheduler** (`core/scheduler.ts`) et **progression** (`core/progress.ts`) sont des
  fonctions pures du **temps injecté**. Seule la vue crée des timers.
- **Sorties** : **ESM** + **IIFE** (CDN, global `LithaCoffeeLoader`) + déclarations `.d.ts`.
- **Budget gzip** : **10 Ko visé, 15 Ko maximum** par bundle (vérifié par `npm run size`).
- Couches et règles d'import : voir `docs/architecture.md` (`core/` n'importe rien).

## 3. Performance (cible 60 fps)

- SVG **léger, dessiné à la main**, inline dans le Shadow DOM ; aucune image ni police externe.
- Animer **uniquement `transform` et `opacity`**.
- **Remplissage du verre** : le café est un rectangle animé en **`translateY`**, à l'intérieur
  d'un **`clipPath` statique en forme de verre**. **Pas de `scaleY`**, qui déformerait la
  surface du café et la crème.
- **Toute transformation d'un élément SVG** utilise **`transform-box: fill-box`** (avec un
  `transform-origin` explicite).
- **Interdit** d'animer `height`, `top`, `margin`, `filter` ou toute propriété déclenchant
  layout/paint.
- Après fermeture, **tous les timers, `requestAnimationFrame` et listeners sont nettoyés**.
  Ce nettoyage a lieu **aussi à tout retrait de l'élément du DOM** (`disconnectedCallback`),
  à n'importe quel moment du chargement. Le Web Component ne se retire jamais lui-même du
  DOM : c'est `LithaLoader` (et donc `wrap`) qui retire l'élément qu'il a créé.

## 4. API publique (résumé — détail dans `docs/api.md`)

**Web Component — attributs :**

| Attribut         | Valeurs                                         | Défaut   |
|------------------|-------------------------------------------------|----------|
| `progress`       | 0–100, borné, **ne recule jamais** (dans un même chargement) | `0` |
| `mode`           | `"auto"` \| `"determinate"` \| `"indeterminate"` | `"auto"` |
| `open`           | booléen ; reflète la visibilité (présent de l'affichage à la fermeture) ; l'ajouter appelle `show()`, le retirer appelle `close()` | absent |
| `show-delay`     | ms                                              | `300`    |
| `min-duration`   | ms                                              | `1000`   |
| `ready-duration` | ms (durée de l'**état final**, prêt ou erreur)  | `1600`   |
| `auto-close`     | booléen                                         | absent   |
| `dismissible`    | booléen (Échap autorisé pendant le chargement)  | absent   |
| `lang`           | `"fr"` \| `"en"`                                | `"fr"`   |
| `drink`          | `"espresso"` \| `"long"` \| `"cappuccino"` (F16) | `"espresso"` |
| `sound`          | booléen (F18, son Web Audio)                    | absent   |
| `volume`         | 0–1                                             | `0.5`    |
| `exit`           | `"ready"` \| `"instant"` (disparition dès `finish()`) | `"ready"` |
| `size`           | `"sm"` \| `"md"` \| `"lg"` (`--litha-size`)     | `"md"`   |
| `backdrop`       | `"none"` \| `"dim"` \| `"blur"`                 | `"none"` |
| `rotate-messages`| booléen (messages toutes les 2 s)               | absent   |

Alias : balise `<litha-loader>`, `hide()` = `close()`, `LithaLoader.track()` = `wrap()`.
Adaptateurs `src/adapters/` (`/react`, `/vue`, `/angular`) : seuls fichiers de `src/` autorisés
à importer un paquet externe (leur framework, `peerDependency` facultative, et le paquet
lui-même par son nom).

- **Méthodes** (élément et `LithaLoader`) : `show()`, `setProgress(n)`, `finish()`,
  `fail(message?)`, `close()`. `LithaLoader` ajoute `destroy()` (retire l'élément et ses
  listeners, sans événement) ; il ne touche au DOM qu'au premier `show()`.
- **Événements DOM** : `litha-show`, `litha-progress`, `litha-ready`, `litha-error`,
  `litha-cancel`, `litha-close`. `detail` : `{ progress }` pour `litha-progress`,
  `{ error }` pour `litha-error`, `{ reason }` pour `litha-close` ; les autres événements
  n'ont pas de `detail`.
  - `reason` de `litha-close` : `"auto"` (fermeture automatique), `"user"` (bouton
    « Fermer » ou Échap à l'état final), `"cancel"` (Échap pendant le chargement avec
    `dismissible`), `"api"` (appel de `close()`), `"replaced"` (un nouveau chargement a
    remplacé celui-ci), `"early"` (`finish()` ou `fail()` avant `show-delay`, rien n'a été
    affiché).
  - `error` de `litha-error` : la raison du rejet pour `wrap()` ; pour `fail(message?)`, le
    message passé (ou `undefined`).
  - `litha-progress` : en mode déterminé, à chaque valeur acceptée ; en mode indéterminé ou
    auto, seulement quand le pourcentage entier affiché change (au plus une fois par image).
  - Chaque chargement affiché émet exactement un `litha-show` et un `litha-close`. Le retrait
    de l'élément du DOM n'émet aucun événement.
- **Callbacks `LithaLoader`** : `onShow`, `onReady`, `onError`, `onCancel`, `onClose`. Ils sont
  appelés en plus des événements DOM, et non à leur place. `onError(error)` reçoit
  `detail.error` et `onClose(reason: LithaCloseReason)` reçoit `detail.reason`.
- **Options `LithaLoader`** : tous les attributs en camelCase (`mode`, `showDelay`,
  `minDuration`, `readyDuration`, `autoClose`, `dismissible`, `lang`, `drink`, `sound`),
  plus `theme`, `messages`, `defaultMessages`, `waitForClose` (pour `wrap`) et les callbacks.
- **`LithaLoader.wrap(promise, options?)`** : affiche le loader autour d'une opération
  asynchrone. Si la promesse est résolue, il appelle `finish()` ; si elle est rejetée, il appelle `fail()`.
  La promesse retournée est réglée **dès la fin de l'opération** (résultat ou erreur propagée),
  et la fenêtre termine son animation par-dessus la page. `waitForClose: true` (défaut `false`)
  attend plutôt la fermeture. Rien ne s'affiche si l'opération se termine avant `show-delay`.
- **`wrap()` simultanés** : plusieurs appels en cours **partagent une seule fenêtre**, grâce à un
  compteur d'opérations en cours. Chaque promesse se règle indépendamment, et la fenêtre
  passe à l'état final quand la **dernière** opération se termine : « erreur » si au moins
  une a échoué, sinon « prêt ». Si plusieurs opérations échouent, l'état erreur montre le
  **premier** échec. Les options du **premier** `wrap()` d'un chargement s'appliquent ; celles
  des appels suivants sont ignorées, sauf `waitForClose`, propre à chaque appel. Un `wrap()`
  qui arrive pendant l'état final ou la fermeture **remplace** le chargement en cours
  (`litha-close` avec `reason: "replaced"`, puis nouveau chargement sans `show-delay`). Il n'y
  a jamais deux fenêtres visibles (testé dans `tests/loader/wrap.test.ts`).
- **`show()`** : sans effet pendant le chargement. Pendant l'état final ou la fermeture, il
  **remplace** le chargement en cours : `litha-close` (`reason: "replaced"`), puis un
  **nouveau chargement à 0**, **sans** `show-delay`, qui émet `litha-show`.
- **`dismissible`** : Échap pendant le chargement émet `litha-cancel` puis ferme la fenêtre.
  L'opération surveillée n'est **pas** interrompue.
- **Message** (F12) : **un seul message**, affiché sur l'**écran LCD** de la machine : le
  pourcentage d'abord (1 s), puis le message **défile une fois** de droite à gauche, puis le
  pourcentage revient jusqu'à « READY ». Message par défaut, humoristique (il n'affirme rien
  sur l'entreprise) : fr « Le café infuse, vos données aussi. » ; en « The coffee is brewing,
  and so is your data. ». Le **premier** message de l'option `messages` **remplace** le
  message par défaut (par exemple un message lié au sujet national) ; `defaultMessages: false`
  sans message personnalisé laisse le pourcentage seul. Les 4 faits **RSE** du §8 (fr/en) sont
  exportés par `CSR_MESSAGES`, pour les passer dans `messages`. Textes exacts dans
  `docs/design.md`.
- **Message d'erreur** : fr « Oups, le café a débordé… Le chargement a échoué. » ;
  en « Oops, the coffee spilled… Loading failed. ».
- **Boissons** (`drink`, F16) : `espresso` (défaut), `long` (café long), `cappuccino`
  (mousse de lait). Seuls les couleurs et les couches du verre changent, pas le timing.
- **Son** (`sound`, F18) : sons courts synthétisés par la **Web Audio API** (aucun fichier),
  **désactivés par défaut**. L'`AudioContext` n'est créé qu'à l'affichage, si `sound` est
  présent, jamais à l'import (SSR). Les navigateurs gardent un `AudioContext` **suspendu**
  tant que l'utilisateur n'a pas interagi avec la page : dans ce cas, le loader tente
  `resume()`, reste **silencieux sans lever d'erreur** et **ne bloque jamais l'affichage**.
- **Progression** : toute valeur hors bornes est ramenée dans 0–100, une valeur non numérique
  est ignorée, et une valeur inférieure à la valeur actuelle est ignorée.

## 5. Progression et timing

- **Portée du non-recul** : la règle « jamais de recul » s'applique **à l'intérieur d'un même
  chargement**, de `show()` à la fermeture. Chaque nouveau chargement repart de 0.
- **Mode déterminé** : `setProgress(n)` pilote le niveau. Atteindre 100 appelle `finish()`.
- **Mode indéterminé** : le remplissage est lent et **asymptotique jusqu'à 90 %**
  (`90 × (1 − e^(−t/τ))`, **τ = 3000 ms**, fonction pure de `t` : ≈ 57 % à 3 s, ≈ 73 % à 5 s,
  ≈ 78 % à 6 s), puis se complète à `finish()`.
- **Mode `auto`** : le loader est indéterminé jusqu'au premier `setProgress()`, puis déterminé.
  Au passage, le niveau affiché **reste au maximum déjà atteint**, sans aucun recul
  (testé dans `tests/core/progress.test.ts`).
- **Anti-flash** :
  - `show-delay` (300 ms) : rien ne s'affiche si l'opération se termine avant ce délai.
  - `min-duration` (1000 ms) : une fois affiché, le loader reste visible au moins ce temps.
  - `ready-duration` (1600 ms) : durée de l'**état final** (prêt **ou erreur**) avant la
    fermeture automatique.
  - La fermeture automatique a lieu à `max(visible + min-duration, final + ready-duration)`.
- **Écran LCD** : pourcentage 1000 ms, puis défilement unique du message à 80 px/s.
- **État prêt** : séquence complète environ 1000 ms après `finish()` (montée du café 300 ms,
  rebond, reflet, vapeur, « Bon café ☕ » qui grandit, puis le sous-titre), ce qui laisse
  environ 600 ms de lecture avant le fondu.
- **Machine d'états** :
  ```
  idle → pending → brewing → ready | error → closing → closed
  pending → closed                 fin avant show-delay : rien ne s'affiche ("early" ou "api")
  brewing → closing                close(), ou Échap avec dismissible
  ready | error | closing → brewing   show() ou wrap() : remplacement ("replaced"), sans show-delay
  ```
- **Cas limites** (voir aussi `docs/cahier-des-charges.md` §5.4) :
  - `finish()` ou `fail()` avant la fin de `show-delay` : rien ne s'affiche ; `litha-ready`
    (ou `litha-error`) puis `litha-close` (`reason: "early"`) sont tout de même émis, mais
    **pas** `litha-show`.
  - `close()` avant la fin de `show-delay` : rien ne s'affiche ; `litha-close`
    (`reason: "api"`) est émis, jamais `litha-show`.
  - `close()` pendant le chargement : **fondu immédiat**, sans état prêt.
  - `show()` ou `wrap()` pendant l'état final ou la fermeture : remplacement (voir §4).
  - Retrait de l'élément du DOM : nettoyage complet, **aucun événement émis**. Les promesses
    de `wrap()` avec `waitForClose: true` cessent alors d'attendre la fermeture : elles se
    règlent dès que leur opération est terminée.

## 6. Scène (6 étapes)

Référence visuelle : `references/litha-loader-reference.gif`, ses images clés
(`references/frame-0*.png`) et le script qui les produit (`references/litha-loader-reference.py`,
géométrie, couleurs et minutage). Détail dans `docs/design.md`.

1. **Démarrage** : machine latérale verte (tête, jambe gauche, plateau), le voyant s'allume
   en clignotant, le bouton du milieu s'enfonce ; l'écran LCD affiche le pourcentage.
2. **Coulée** : le filet unique pousse depuis le bec et garde une largeur constante ; le verre
   transparent se remplit (café et crème à surface ondulée, bulles, éclaboussures) ; le tas de
   grains s'enfonce dans la machine et l'eau du réservoir baisse (jusqu'à 30 %) ; très légère
   vibration de la machine.
3. **Attente prolongée** : le message défile une fois sur l'écran LCD ; « Chargement » et ses
   trois points en vague sous la machine ; détails vivants (grains, bulles, vagues).
4. **Café prêt** : le filet se détache, le verre est plein et rebondit, un reflet le traverse,
   la vapeur monte ; « Bon café ☕ » grandit avec la vapeur puis « Prêt à être dégusté »
   apparaît ; l'écran affiche « READY » en clignotant.
5. **Erreur** : le filet s'arrête, une petite flaque sur le plateau, l'écran affiche « ERROR »
   et le message « Oups, le café a débordé… Le chargement a échoué. » en ambre, sans effet
   alarmant.
6. **Fermeture** : la fenêtre disparaît en fondu (`opacity`).

## 7. Accessibilité

- Modale : **`<dialog>` natif ouvert avec `showModal()`**, avec `aria-labelledby` vers le titre.
  Le navigateur gère l'inertie de la page, le placement du focus et sa restauration à la
  fermeture. **Pas de focus-trap manuel.**
- **Échap** : l'événement `cancel` est bloqué (`preventDefault`) pendant le chargement, sauf
  avec `dismissible`. Il est autorisé à l'état final.
- **Bouton « Fermer »** (part `close-button`) affiché à l'état final si `auto-close` est
  désactivé. Il reçoit alors le focus.
- `role="progressbar"` avec `aria-valuemin`/`aria-valuemax` ; `aria-valuenow` et
  `aria-valuetext` (« Remplissage : 60 % ») **uniquement en mode déterminé**.
- **Annonces `aria-live="polite"` modérées** : aux paliers de 25 %, 50 % et 75 % (mode
  déterminé), à l'état prêt et à l'état erreur. Jamais à chaque 1 %. Le message de l'écran
  LCD est exposé une seule fois par `aria-describedby` sur le `<dialog>`, jamais annoncé.
- `prefers-reduced-motion: reduce` : aucune boucle (ni vibration, ni vagues, ni bulles, ni
  vapeur), aucun défilement sur l'écran LCD (alternance du pourcentage et d'un message court
  statique), textes affichés sans grossissement, transitions courtes.
- Mode sombre : l'hôte porte les valeurs claires des tokens `--litha-*` et
  `color-scheme: light dark` ; un bloc `@supports (color: light-dark(#000, #fff))` écrit
  `light-dark(clair, sombre)` pour les tokens qui changent en sombre. Le thème suit donc
  `prefers-color-scheme`, et `litha-coffee-loader { color-scheme: dark }` (ou `light`) le force.
  Sans prise en charge de `light-dark()`, les valeurs claires s'appliquent.
- Contraste conforme **WCAG AA** (texte ≥ 4.5:1, éléments graphiques ≥ 3:1), dans les deux thèmes.
- L'attribut `lang` est appliqué au contenu.

## 7 bis. Responsive (F19, essentielle)

- Cibles : mobile **portrait** (dès 320 px), mobile **paysage** (ex. 640 × 360), **desktop**.
- SVG avec `viewBox`, **sans taille fixe en pixels** : taille relative au conteneur.
- `<dialog>` transparent (sans carte), largeur `fit-content` (au plus `100vw` − 16 px), machine
  `clamp(120px, 18vmin, 200px)` (`size`), hauteur maximale `100dvh` moins une marge, aucun
  défilement horizontal. En paysage de faible hauteur, machine et texte côte à côte.
- Bouton « Fermer » d'au moins 44 × 44 px.
- Mise en page par media queries uniquement, jamais d'animation de dimensions (§3).

## 8. Identité visuelle et RSE — Litha Espresso Chartres

- **Aux couleurs de Litha Espresso** (obligatoire) : machine **verte `#275A39`** avec
  **texte blanc**, contours brun foncé `#3A2A22`, liseré doré `#E1BD8F`. Ce vert est relevé sur le logo et reste **approximatif** : ne jamais le
  présenter comme une valeur officielle.
- **Ne pas reproduire le logo** : seul le nom « Litha Espresso » est écrit en texte simple
  sur la machine et sur le verre (étiquette enroulée autour du verre). La machine est **originale** : elle s'inspire des machines
  professionnelles sans copier un modèle existant.
- Le reste de la palette (bruns, crème) est défini **uniquement** par des variables
  `--litha-*`, en **valeurs par défaut à ajuster** (voir `docs/design.md`). Le verre porte
  « Litha » seulement (la machine porte le nom complet).
- Les messages **RSE** (fr et en, exportés par `CSR_MESSAGES`) sont fondés **UNIQUEMENT** sur
  ces faits :
  1. torréfaction aux granulés de bois ;
  2. emballages biosourcés ;
  3. rémunération équitable des producteurs ;
  4. transport du café par voilier-cargo.
- **N'inventer aucune autre affirmation** sur l'entreprise (chiffres, labels, lieux, etc.).
- Le message **par défaut** est humoristique : il est autorisé à condition de ne rien affirmer
  sur l'entreprise.

## 9. Structure du projet

```
src/
  index.ts            entrée publique : ré-exports + enregistrement protégé
  core/               logique pure, AUCUN import, ni DOM ni timer
    constants.ts      nom de balise, événements, valeurs par défaut, τ, plafond 90 %
    progress.ts       bornage, non-recul (par chargement), courbe asymptotique (temps injecté)
    scheduler.ts      machine d'états anti-flash et scène (temps injecté)
    messages.ts       textes par défaut fr/en (dont l'état erreur), message LCD, CSR_MESSAGES
    drinks.ts         profils des boissons espresso / long / cappuccino (F16), données pures, types locaux
  view/               Custom Element et rendu (importe core, a11y, types)
    element.ts        classe LithaCoffeeLoaderElement (<dialog> + showModal)
    template.ts       contenu du Shadow DOM
    machine.ts        SVG de la machine
    styles.ts         CSS + tokens --litha-* (clair/sombre)
    sound.ts          son Web Audio (F18), AudioContext créé à l'affichage si `sound`, désactivé par défaut
  a11y/               aria, live-region, motion (importe types en type-only)
  loader/             classe LithaLoader + wrap, fenêtre partagée (importe view, core, types)
  types/              types publics, déclarations seules, aucun import
demo/                 site de café fictif à routage par hash (importe src/index.ts uniquement)
examples/plain-html/  page autonome : build IIFE chargé par une balise <script>, sans build
references/           référence visuelle (GIF, images clés, script Python), non modifiée
tests/                core/, view/, a11y/, loader/, ssr.test.ts, architecture.test.ts
docs/                 cahier-des-charges.md, architecture.md, api.md, design.md
scripts/size.mjs      contrôle du budget gzip (10 Ko visé, 15 Ko max)
dist/                 sortie de build (non versionnée)
README.md             doc développeur avec GIF (à rédiger)
```

Documents de référence, à lire avant de modifier une couche :
- `docs/cahier-des-charges.md` : **référence fonctionnelle** (exigences F1–F19, éléments attendus officiels, cas limites,
  critères d'acceptation).
- `docs/architecture.md` : couches, **règles d'import**, SSR, cycle de vie.
- `docs/api.md` : attributs, options, méthodes, callbacks et événements, avec types et défauts.
- `docs/design.md` : palette et contrastes, textes exacts des messages, machine.

Toute modification de l'API ou de la palette doit mettre à jour le document
correspondant dans le même commit.

## 10. Commandes

| Action               | Commande                     |
|----------------------|------------------------------|
| Installer            | `npm install`                |
| Dev (démo + reload)  | `npm run dev`                |
| Build (ESM + IIFE + .d.ts) | `npm run build`        |
| Tests                | `npm test`                   |
| Vérifier la taille   | `npm run size`               |
| Prévisualiser paquet | `npm pack --dry-run`         |
| Publier              | `npm publish --access public`|

Avant toute publication : `npm run build && npm test && npm run size` doivent passer.

**Environnements de test (Vitest)** :
- **jsdom est exclu** : il n'implémente pas `HTMLDialogElement.showModal()`.
- **happy-dom** pour `tests/view/`, `tests/loader/` et `tests/a11y/`, déclaré par un projet
  Vitest dédié dans `vitest.config.ts`.
- **node** (sans DOM) pour `tests/core/`, `tests/ssr.test.ts` et `tests/architecture.test.ts`.
- Le comportement natif du `<dialog>` (page inerte, restauration du focus, *close watcher*
  sur Échap) n'est pas simulé fidèlement par happy-dom. Il se vérifie à la main sur la démo,
  dans Chrome, Firefox et Safari.

## 11. Livrables

- Paquet publié sur **npm**.
- **Dépôt GitHub public** avec le code source.
- **Démo accessible en ligne** (obligatoire) permettant de tester toutes les options :
  **GitHub Pages** si le dépôt est public, sinon **Netlify**.
- **README** complet avec **GIF** : installation, exemples, tableau des options.
- **Exemples React, Vue et Angular** dans le README et la démo (extraits de code), **sans
  dépendance ajoutée** au paquet.
- **Intégration** dans l'application du sujet national, **installée via npm** (pas de copie
  de fichiers).

## 12. Priorités

1. **F1–F11 et F19** (essentielles) : modale `<dialog>`, machine et verre, modes déterminé,
   indéterminé et auto, progression bornée et monotone, état prêt, fermeture, `wrap()`,
   anti-flash, état erreur, interface responsive.
2. **F12–F15** (importantes) : message de l'écran LCD, événements et callbacks, annulation
   (`dismissible`), langues.
3. **F16–F18** (bonus) : types de boissons, easter egg, son.

F19 a été ajoutée après la publication des éléments attendus officiels (voir
`docs/cahier-des-charges.md` §2.1). Elle garde le numéro 19 pour ne pas décaler les autres.

## 13. Décisions ouvertes

- **Easter egg** (F17) : nature et déclencheur.
- **Langue arabe** (F15) : à ajouter ou non (implique `dir="rtl"`).
- **Intégration au sujet national** : moments de chargement utilisés dans l'application et
  messages liés au sujet.

Tranchées : boissons (F16), son (F18), couleurs (§8), responsive (F19), éléments attendus.

## 14. Plan B

Si le nom `litha-coffee-loader` est déjà pris sur npm, publier sous le nom à scope
**`@<mon-username>/litha-coffee-loader`**, en remplaçant `<mon-username>` par l'identifiant npm. Le nom de la balise
`<litha-coffee-loader>` ne change pas.

## 15. Méthode de travail

- Proposer un plan et attendre l'accord avant d'implémenter.
- Réaliser **une étape à la fois**, puis s'arrêter pour que l'utilisateur teste.
- **Ne jamais lancer `npm publish`** sans demander explicitement.

## 16. Git

- **Ne jamais** ajouter Claude comme co-auteur (`Co-Authored-By`), ni aucune mention de
  Claude ou d'Anthropic, dans les messages de commit ou les descriptions de PR.
