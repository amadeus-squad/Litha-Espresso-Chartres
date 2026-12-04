# API — litha-coffee-loader

> Paquet : `@brahimelghalawi/litha-coffee-loader` (plan B, CLAUDE.md §14). Balise :
> `<litha-coffee-loader>`. Référence fonctionnelle : `docs/cahier-des-charges.md` §6.
> Le paquet n'est pas encore publié : les commandes ci-dessous valent à partir de la
> première publication.

## Installation

```sh
npm install @brahimelghalawi/litha-coffee-loader
```

```js
// Enregistre <litha-coffee-loader> (effet de bord voulu) et donne accès à LithaLoader.
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";
```

Un simple `import "@brahimelghalawi/litha-coffee-loader";` suffit pour utiliser la balise
seule. L'import est sans erreur en SSR : la balise n'est enregistrée que dans un navigateur.

## Web Component `<litha-coffee-loader>`

### Attributs

| Attribut | Type | Défaut | Description |
|---|---|---|---|
| `progress` | nombre 0–100 | `0` | Progression. Hors bornes : ramenée dans 0–100 ; non numérique : ignorée ; inférieure à la valeur actuelle : ignorée (jamais de recul dans un même chargement). Même effet que `setProgress(n)`. |
| `mode` | `"auto"` \| `"determinate"` \| `"indeterminate"` | `"auto"` | `determinate` : la progression pilote le niveau. `indeterminate` : remplissage asymptotique jusqu'à 90 %. `auto` : indéterminé jusqu'au premier `setProgress()`, puis déterminé, sans recul. |
| `open` | booléen | absent | Reflète la visibilité : présent pendant que la fenêtre est affichée, de l'affichage (`brewing`) jusqu'à la fermeture (`closed`). L'ajouter appelle `show()` ; le retirer appelle `close()`. Les changements faits par le composant lui-même ne relancent ni `show()` ni `close()`. |
| `show-delay` | ms | `300` | Rien ne s'affiche si l'opération se termine avant ce délai. |
| `min-duration` | ms | `1000` | Une fois affiché, le loader reste visible au moins ce temps. |
| `ready-duration` | ms | `1600` | Durée de l'état final (prêt ou erreur) avant la fermeture automatique. |
| `auto-close` | booléen | absent | Fermeture automatique à `max(visible + min-duration, final + ready-duration)`. Absent : un bouton « Fermer » apparaît à l'état final et reçoit le focus. |
| `dismissible` | booléen | absent | Échap autorisé **pendant** le chargement : émet `litha-cancel` puis ferme la fenêtre. |
| `lang` | `"fr"` \| `"en"` | `"fr"` | Langue des textes, appliquée au contenu du Shadow DOM. |
| `drink` | `"espresso"` \| `"long"` \| `"cappuccino"` | `"espresso"` | Boisson (F16) : seules les couleurs et les couches du verre changent, pas le timing. |
| `sound` | booléen | absent | Sons courts et doux synthétisés par la Web Audio API (F18), sans fichier audio. Désactivés par défaut ; pris en compte au prochain affichage. Voir [Son](#son-f18). |
| `volume` | nombre 0–1 | `0.5` | Volume du son. Hors bornes : ramené dans 0–1. |
| `exit` | `"ready"` \| `"instant"` | `"ready"` | Fin du chargement. `ready` : état « Bon café ☕ » animé, puis fermeture. `instant` : à `finish()` (ou à 100 %), la fenêtre disparaît **tout de suite**, dans la même tâche : sans `min-duration`, sans attendre l'animation, sans fondu. `litha-ready` puis `litha-close` (`reason: "auto"`) sont émis aussitôt ; le son s'éteint en 60 ms. `show-delay` reste appliqué. L'état erreur n'est pas concerné. |
| `size` | `"sm"` \| `"md"` \| `"lg"` | `"md"` | Taille de la machine : `clamp(96px, 13vmin, 150px)`, `clamp(120px, 18vmin, 200px)`, `clamp(160px, 26vmin, 280px)`. La variable `--litha-size` (ou `theme.size`) la remplace. |
| `backdrop` | `"none"` \| `"dim"` \| `"blur"` | `"none"` | Fond derrière la fenêtre. `none` : transparent, la page reste visible (elle est tout de même inerte). `dim` : voile sombre. `blur` : voile clair et flou de 6 px. |
| `rotate-messages` | booléen | absent | Fait défiler, toutes les 2 s, de courts messages humoristiques sous la machine à la place de « Chargement » (`ROTATING_MESSAGES`, ou `texts.rotating`). Désactivé par défaut. Mouvements réduits : pas de rotation. |

### Propriétés JS

Chaque attribut a une propriété du même nom en camelCase. Quatre propriétés n'ont pas
d'attribut, car leurs valeurs sont des objets ou des tableaux. Une valeur invalide d'un
attribut à valeurs fixes (`mode`, `lang`, `drink`, `exit`, `size`, `backdrop`) donne sa
valeur par défaut.

| Propriété | Type | Défaut | Attribut |
|---|---|---|---|
| `progress` | `number` | `0` | `progress` |
| `mode` | `"auto" \| "determinate" \| "indeterminate"` | `"auto"` | `mode` |
| `open` | `boolean` | `false` | `open` |
| `showDelay` | `number` | `300` | `show-delay` |
| `minDuration` | `number` | `1000` | `min-duration` |
| `readyDuration` | `number` | `1600` | `ready-duration` |
| `autoClose` | `boolean` | `false` | `auto-close` |
| `dismissible` | `boolean` | `false` | `dismissible` |
| `lang` | `"fr" \| "en"` | `"fr"` | `lang` |
| `drink` | `"espresso" \| "long" \| "cappuccino"` | `"espresso"` | `drink` |
| `sound` | `boolean` | `false` | `sound` |
| `volume` | `number` | `0.5` | `volume` |
| `exit` | `"ready" \| "instant"` | `"ready"` | `exit` |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | `size` |
| `backdrop` | `"none" \| "dim" \| "blur"` | `"none"` | `backdrop` |
| `rotateMessages` | `boolean` | `false` | `rotate-messages` |
| `messages` | `string[]` | `[]` | — (propriété uniquement) |
| `defaultMessages` | `boolean` | `true` | — (propriété uniquement) |
| `theme` | `LithaTheme` (objet) | `{}` | — (propriété uniquement) |
| `texts` | `Partial<LithaTexts>` | `{}` | — (propriété uniquement) : remplace les textes affichés (voir [Textes](#textes-texts)). |

### Méthodes

| Méthode | Description |
|---|---|
| `show(): void` | Démarre un chargement, progression à 0, après `show-delay`. Sans effet pendant le chargement (`pending`, `brewing`). Pendant l'état final ou la fermeture : **remplacement** ; le chargement en cours se termine par `litha-close` (`reason: "replaced"`), puis un nouveau chargement démarre aussitôt à 0, **sans** `show-delay`, et émet `litha-show`. |
| `setProgress(n: number): void` | Fixe la progression (règles de l'attribut `progress`). Atteindre 100 appelle `finish()`. En mode `auto`, le premier appel passe en mode déterminé sans recul. |
| `finish(): void` | Complète le verre et passe à l'état « Bon café ☕ ». |
| `fail(message?: string): void` | Passe à l'état erreur, avec un message bienveillant (texte par défaut ou `message`). `litha-error` reçoit `{ error: message }` (`undefined` sans message). |
| `close(): void` | Ferme la fenêtre en fondu ; `litha-close` avec `reason: "api"`. Pendant le chargement : fondu immédiat, sans état prêt. Avant `show-delay` : rien ne s'affiche, `litha-close` (`reason: "api"`) est émis, jamais `litha-show`. |
| `hide(): void` | Alias de `close()`. |

### Événements DOM

`CustomEvent` avec `bubbles: true` et `composed: true`.

| Événement | Moment | `detail` |
|---|---|---|
| `litha-show` | La fenêtre devient visible (après `show-delay`). | — |
| `litha-progress` | Mode déterminé : à chaque valeur acceptée. Mode indéterminé ou auto : seulement quand le pourcentage entier affiché change (au plus une fois par image). | `{ progress: number }` |
| `litha-ready` | Le café est prêt (100 %). | — |
| `litha-error` | `fail()` est appelé, ou la promesse de `wrap()` est rejetée. | `{ error: unknown }` |
| `litha-cancel` | Échap pendant le chargement, avec `dismissible`. | — |
| `litha-close` | La fenêtre est fermée, ou le chargement s'est terminé sans rien afficher. | `{ reason: LithaCloseReason }` |

`detail.error` : pour `wrap()`, la raison du rejet (le **premier** échec si plusieurs
opérations échouent) ; pour `fail(message?)`, le message passé, ou `undefined`.

`detail.reason` de `litha-close`, de type
`LithaCloseReason = "auto" | "user" | "cancel" | "api" | "replaced" | "early"` :

| `reason` | Cas |
|---|---|
| `"auto"` | Fermeture automatique (`auto-close`). |
| `"user"` | Bouton « Fermer », ou Échap à l'état final. |
| `"cancel"` | Échap pendant le chargement, avec `dismissible` (après `litha-cancel`). |
| `"api"` | Appel de `close()` (ou retrait de l'attribut `open`), y compris avant `show-delay`. |
| `"replaced"` | Un nouveau chargement (`show()` ou `wrap()`) a remplacé celui-ci pendant l'état final ou la fermeture. |
| `"early"` | `finish()` ou `fail()` avant `show-delay` : rien n'a été affiché. |

Règles :

- Chaque chargement affiché émet exactement **un** `litha-show` et **un** `litha-close`.
- Un chargement terminé avant `show-delay` émet un `litha-close` (`"early"` ou `"api"`), et
  jamais `litha-show`.
- Le retrait de l'élément du DOM n'émet **aucun** événement.

## Classe `LithaLoader`

`LithaLoader` crée et pilote un `<litha-coffee-loader>`, puis retire l'élément qu'il a
créé après `litha-close`, sauf avec `reason: "replaced"` : le nouveau chargement réutilise
alors la même fenêtre.

```ts
new LithaLoader(options?: LithaLoaderOptions)
```

- La construction ne touche pas au DOM (compatible SSR). L'élément est créé et ajouté à
  `document.body` au premier `show()`, avec les options converties en attributs et en
  propriétés ; une option absente laisse la valeur par défaut.
- Après `litha-close` (raison autre que `"replaced"`), l'élément est retiré ; le `show()`
  suivant en crée un nouveau. Il en va de même si un tiers retire l'élément du DOM.
- Sans DOM (rendu serveur), toutes les méthodes sont sans effet.

| Méthode | Description |
|---|---|
| `show()`, `setProgress(n)`, `finish()`, `fail(message?)`, `close()` | Mêmes règles que les méthodes de l'élément. Avant le premier `show()`, les quatre dernières sont sans effet. |
| `hide()` | Alias de `close()`. |
| `track(operation)` | Instance : `show()`, puis `finish()` si l'opération réussit, `fail()` si elle échoue (`detail.error` : la raison du rejet). Renvoie l'opération telle quelle. |
| `LithaLoader.track(operation, options?)` | Statique : alias de `LithaLoader.wrap()`. |
| `destroy()` | Retire l'élément et tous les listeners ajoutés par `LithaLoader`, sans émettre d'événement (comme tout retrait du DOM) ; les timers de l'élément sont nettoyés. Un `show()` ultérieur crée un nouvel élément. |
| `LithaLoader.wrap(operation, options?)` | Statique, voir ci-dessous. |

### Options

| Option | Type | Défaut | Description |
|---|---|---|---|
| `mode` | `"auto" \| "determinate" \| "indeterminate"` | `"auto"` | Attribut `mode`. |
| `showDelay` | `number` (ms) | `300` | Attribut `show-delay`. |
| `minDuration` | `number` (ms) | `1000` | Attribut `min-duration`. |
| `readyDuration` | `number` (ms) | `1600` | Attribut `ready-duration`. |
| `autoClose` | `boolean` | `false` | Attribut `auto-close`. |
| `dismissible` | `boolean` | `false` | Attribut `dismissible`. |
| `lang` | `"fr" \| "en"` | `"fr"` | Attribut `lang`. |
| `drink` | `"espresso" \| "long" \| "cappuccino"` | `"espresso"` | Attribut `drink` (F16). |
| `sound` | `boolean` | `false` | Attribut `sound` (F18). |
| `volume` | `number` (0–1) | `0.5` | Attribut `volume`. |
| `exit` | `"ready" \| "instant"` | `"ready"` | Attribut `exit`. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Attribut `size`. |
| `backdrop` | `"none" \| "dim" \| "blur"` | `"none"` | Attribut `backdrop`. |
| `rotateMessages` | `boolean` | `false` | Attribut `rotate-messages`. |
| `texts` | `Partial<LithaTexts>` | `{}` | Textes affichés (voir [Textes](#textes-texts)). |
| `theme` | `LithaTheme` | `{}` | Objet converti en variables `--litha-*` sur l'hôte (voir Personnalisation). |
| `messages` | `string[]` | `[]` | Le **premier** message remplace le message par défaut de l'écran LCD (par exemple lié au sujet national). |
| `defaultMessages` | `boolean` | `true` | `false` retire le message par défaut : sans message personnalisé, l'écran n'affiche que le pourcentage. |
| `waitForClose` | `boolean` | `false` | Pour `wrap()`, propre à chaque appel : la promesse retournée se règle après le `litha-close` de son chargement, et non dès la fin de l'opération. |
| `onShow` | `() => void` | — | Appelé avec `litha-show`. |
| `onReady` | `() => void` | — | Appelé avec `litha-ready`. |
| `onError` | `(error: unknown) => void` | — | Appelé avec `litha-error`, avec la même valeur que `detail.error`. |
| `onCancel` | `() => void` | — | Appelé avec `litha-cancel`. |
| `onClose` | `(reason: LithaCloseReason) => void` | — | Appelé avec `litha-close`, avec la même valeur que `detail.reason`. |

Les callbacks sont appelés **en plus** des événements DOM, et non à leur place.

### `LithaLoader.wrap(promise, options?)`

```ts
LithaLoader.wrap<T>(operation: PromiseLike<T> | T, options?: LithaLoaderOptions): Promise<T>
```

Une valeur qui n'est pas une promesse est traitée comme une opération déjà terminée (rien ne
s'affiche). Sans DOM (rendu serveur), `wrap()` renvoie l'opération sans rien afficher.

- Affiche le loader autour d'une opération asynchrone. Résolue → `finish()` ; rejetée →
  `fail()` (événement `litha-error`).
- La promesse retournée se règle **dès la fin de l'opération**, avec le résultat ou l'erreur
  propagée ; la fenêtre termine son animation par-dessus la page. Avec `waitForClose: true`,
  elle se règle après la fermeture.
- Rien ne s'affiche si l'opération se termine avant `show-delay`.
- Plusieurs `wrap()` simultanés **partagent une seule fenêtre** : elle passe à l'état final
  quand la **dernière** opération se termine, « erreur » si au moins une a échoué. Si
  plusieurs échouent, l'état erreur montre le **premier** échec (`detail.error`).
- Les options du **premier** `wrap()` d'un chargement s'appliquent ; celles des appels
  suivants sont ignorées, sauf `waitForClose`, propre à chaque appel.
- Chaque promesse retournée se règle avec **son propre** résultat ou **sa propre** erreur.
- L'état erreur de `wrap()` affiche le message d'erreur par défaut, même si la raison du
  rejet est un texte (souvent technique) ; la raison est transmise dans `detail.error` et à
  `onError`.
- `wrap()` pendant l'état final ou la fermeture : remplacement, comme `show()`
  (`litha-close` avec `reason: "replaced"`, puis nouveau chargement sans `show-delay`).
- Si l'élément est retiré du DOM, aucun événement n'est émis ; les promesses avec
  `waitForClose: true` cessent d'attendre la fermeture et se règlent dès que leur opération
  est terminée.
- L'annulation par Échap (`dismissible`) n'interrompt pas l'opération : sa promesse se règle
  normalement.

## Cas limites

Repris du cahier des charges §5.4 :

- `finish()` ou `fail()` avant la fin de `show-delay` : rien ne s'affiche ; `litha-ready`
  (ou `litha-error`) puis `litha-close` (`reason: "early"`) sont émis, mais **pas**
  `litha-show`.
- `close()` avant la fin de `show-delay` : rien ne s'affiche ; `litha-close`
  (`reason: "api"`) est émis, jamais `litha-show`.
- `show()` pendant le chargement (`pending` ou `brewing`) : sans effet.
- `show()` pendant l'état final (prêt ou erreur) ou la fermeture : le chargement en cours se
  termine par `litha-close` (`reason: "replaced"`), puis un nouveau chargement démarre
  aussitôt à 0, **sans** `show-delay`, et émet `litha-show`.
- `close()` pendant le chargement : fondu immédiat, sans état prêt.
- Plusieurs `wrap()` : la fenêtre passe à l'état final quand la **dernière** opération se
  termine ; si au moins une a échoué, l'état final est « erreur » et montre le **premier**
  échec. Options du premier `wrap()` du chargement, sauf `waitForClose`, propre à chaque
  appel ; chaque promesse se règle avec son propre résultat ou sa propre erreur.
- `wrap()` pendant l'état final ou la fermeture : même remplacement que `show()`.
- Retrait de l'élément du DOM à tout moment : nettoyage complet des timers et listeners,
  aucun événement émis ; les promesses de `wrap()` avec `waitForClose: true` se règlent dès
  que leur opération est terminée.
- Chaque chargement affiché émet exactement un `litha-show` et un `litha-close`.

## Accessibilité

- Fenêtre modale native (`<dialog>` ouvert avec `showModal()`), nommée par son titre et
  décrite par le message de l'écran LCD (exposé une seule fois, jamais annoncé).
- `role="progressbar"` : `aria-valuenow` et `aria-valuetext` (« Remplissage : 60 % »,
  « Filling: 60% ») **en mode déterminé uniquement** ; retirés en mode indéterminé et en
  mode `auto` avant le premier `setProgress()`.
- Annonces `aria-live="polite"` : paliers 25, 50 et 75 % en mode déterminé (une fois chacun
  par chargement ; un saut n'annonce que le plus haut palier franchi), état prêt
  (« Bon café » / « Enjoy your coffee ») et état erreur (message affiché). Aucune annonce
  pendant le remplissage indéterminé.
- Échap bloqué pendant le chargement, sauf avec `dismissible` ; autorisé à l'état final.
  Sans `auto-close`, le bouton « Fermer » (au moins 44 × 44 px) reçoit le focus à l'état final.
- `prefers-reduced-motion` et thème sombre : voir `docs/design.md`.
- Le son (`sound`) est désactivé par défaut et n'est jamais nécessaire pour comprendre l'état :
  chaque son double une information visible et annoncée.

## Son (F18)

Activé par l'attribut `sound` (ou l'option `sound: true`), volume réglé par `volume` (0–1,
défaut 0,5). Tous les sons sont **synthétisés** par la Web Audio API : aucun fichier audio,
aucune ressource tierce. Le code du son est un **bloc séparé** (1,4 Ko gzip) chargé seulement
au premier affichage avec `sound` (le build IIFE l'inclut).

| Moment | Son | Synthèse |
|---|---|---|
| Le voyant s'allume (affichage) | Petit déclic | Bruit filtré (passe-haut), 30 ms |
| Les grains descendent (+300 ms) | Broyage grave, 0,6 s | Dent de scie à 62 Hz, passe-bas, léger trémolo |
| Le café coule (+300 ms jusqu'à la fin) | Écoulement continu et doux | Bruit **rose**, filtre passe-bande dont le centre se promène lentement au hasard entre ~850 et ~1 950 Hz (bande 600–2 500 Hz), volume modulé lentement ; **fondu d'entrée de 150 ms** |
| Pendant l'écoulement | « Glouglou » | 0 à 2 bulles toutes les 400 ms, à des instants aléatoires : sinus courts (40–90 ms) qui montent de ~300 à ~900 Hz |
| Café prêt, avec la vapeur | « Ding » à deux notes | Deux sinus (880 Hz puis 1 318 Hz) |
| Erreur | « Bloop » grave, jamais agressif | Sinus qui descend de 300 à 95 Hz |
| Fermeture | Fondu | Volume ramené à 0 en **60 ms** (≤ 80 ms), puis contexte fermé |

- **Création** : l'`AudioContext` est créé à l'affichage (passage à `brewing`), seulement si
  `sound` est présent ; jamais à l'import (SSR), ni si le chargement se termine avant
  `show-delay`.
- **Contexte suspendu** : les navigateurs suspendent l'audio tant que l'utilisateur n'a pas
  interagi avec la page. Le loader appelle `resume()` ; tant que le contexte reste suspendu,
  il est silencieux, sans erreur, et l'affichage n'attend jamais le son. Un son ponctuel qui
  n'a pas pu jouer à temps est abandonné (jamais rejoué en rafale).
- **Onglet masqué** (`document.hidden`) : l'audio est suspendu et les animations sont mises
  en pause ; tout reprend au retour.
- **Mouvements réduits** : les sons restent (ce n'est pas du mouvement), sauf le broyage.
- **Nettoyage** : à la fermeture, au remplacement d'un chargement, au retrait du DOM et à
  `destroy()`, tous les nœuds sont arrêtés et le contexte est fermé.
- Sans Web Audio (navigateur ancien) : aucun son, aucune erreur.

## Personnalisation

### Variables CSS `--litha-*`

À définir sur l'élément (ou un ancêtre). Valeurs par défaut et contrastes : `docs/design.md`.
Ce sont des **valeurs par défaut à ajuster**, et non une charte officielle.

| Variable | Rôle |
|---|---|
| `--litha-primary` | Machine, plateau, bouton « Fermer », étiquette du verre |
| `--litha-primary-deep` | Lettres de l'étiquette vers les bords du verre |
| `--litha-primary-hi` | Liserés clairs de la tête et du plateau |
| `--litha-on-primary` | Texte sur `--litha-primary` (nom « Litha Espresso », bouton) |
| `--litha-ink` | Contours, couvercle de la trémie, porte-filtre, anse du verre |
| `--litha-bg` | Halo derrière les textes, pour les garder lisibles sur la page (la fenêtre n'a plus de carte : fond transparent) |
| `--litha-text` | « Chargement » et ses points |
| `--litha-muted` | Sous-titre de l'état prêt |
| `--litha-gold` | Liseré doré de la tête |
| `--litha-steel` | Tête de groupe |
| `--litha-glass` | Remplissage transparent du verre |
| `--litha-lcd` | Fond de l'écran LCD |
| `--litha-lcd-text` | Texte de l'écran LCD |
| `--litha-lcd-error` | « ERROR » sur l'écran LCD |
| `--litha-power-light` | Voyant allumé et son halo |
| `--litha-coffee` | Café (espresso, cappuccino), filet, flaque |
| `--litha-coffee-long` | Café long |
| `--litha-crema` | Crème |
| `--litha-milk-foam` | Mousse de lait (cappuccino) |
| `--litha-cocoa` | Fine couche de cacao sur la mousse (cappuccino) |
| `--litha-success` | Texte « Bon café ☕ » |
| `--litha-error` | Message de l'état erreur (ambre) |
| `--litha-focus` | Anneau de focus |
| `--litha-backdrop` | Voile de `backdrop="dim"` |
| `--litha-backdrop-blur` | Voile clair de `backdrop="blur"` (avec un flou de 6 px) |
| `--litha-size` | Largeur de la machine (défaut `clamp(120px, 18vmin, 200px)`) |
| `--litha-font` | Pile de polices système (aucune police externe) |
| `--litha-font-mono` | Police monospace système de l'écran LCD |

Le thème suit `color-scheme` : `litha-coffee-loader { color-scheme: dark }` (ou `light`) force
le sombre (ou le clair). Une variable définie par l'intégrateur s'applique aux deux thèmes. Pour un thème sombre
personnalisé, la redéfinir dans sa propre règle `@media (prefers-color-scheme: dark)`.

### `::part()`

Six parties exposées : `dialog`, `machine` (SVG), `glass` (verre), `coffee` (boisson),
`message` (texte défilant de l'écran LCD), `close-button`.

```css
litha-coffee-loader::part(dialog) { border-radius: 1rem; }
litha-coffee-loader::part(close-button) { font-weight: 600; }
```

### Option `theme`

Objet dont chaque clé camelCase devient une variable `--litha-*` en kebab-case sur l'hôte
(`primary` → `--litha-primary`, `onPrimary` → `--litha-on-primary`, `milkFoam` →
`--litha-milk-foam`…).

```js
const loader = new LithaLoader({
  theme: { primary: "#275A39", onPrimary: "#FFFFFF" },
});
```

### Messages

- **Un seul message**, sur l'écran LCD de la machine : le pourcentage pendant 1 s, puis le
  message défile une fois de droite à gauche (80 px/s), puis le pourcentage revient jusqu'à
  « READY ». Avec `prefers-reduced-motion`, pas de défilement : l'écran alterne le pourcentage
  et une version courte du message.
- Message par défaut : « Le café infuse, vos données aussi. » / « The coffee is brewing, and so
  is your data. ».
- Le **premier** message de `messages` **remplace** le message par défaut (les suivants sont
  ignorés) ; `defaultMessages: false` sans message personnalisé : pourcentage seul.
- Le message est exposé une fois aux technologies d'assistance (`aria-describedby` du
  `<dialog>`), jamais annoncé à répétition.
- Faits RSE de Litha Espresso, prêts à l'emploi : `CSR_MESSAGES.fr` et `CSR_MESSAGES.en` (4 faits
  chacun), exportés par le paquet.

```js
import { CSR_MESSAGES } from "@brahimelghalawi/litha-coffee-loader";
loader.messages = [CSR_MESSAGES.fr[0]]; // « Litha Espresso torréfie son café aux granulés de bois. »
```

### Textes (`texts`)

Tous les textes affichés sont en français par défaut (`lang="fr"`) et se remplacent un par un
avec `texts` (propriété de l'élément ou option de `LithaLoader`) ; les clés absentes gardent
le texte de la langue.

| Clé | Défaut (fr) | Défaut (en) |
|---|---|---|
| `title` | Préparation de votre café | Preparing your coffee |
| `loading` | Chargement | Loading |
| `ready` | Bon café ☕ | Enjoy your coffee ☕ |
| `readySubtitle` | Prêt à être dégusté | Ready to enjoy |
| `error` | Oups, le café a débordé… Le chargement a échoué. | Oops, the coffee spilled… Loading failed. |
| `close` | Fermer | Close |
| `rotating` | `ROTATING_MESSAGES.fr` | `ROTATING_MESSAGES.en` |

`rotating` sert avec `rotate-messages` : un message toutes les 2 s, à la place de
« Chargement ». Messages par défaut (fr) : « Mouture en cours », « On tasse le café »,
« L'eau chauffe », « Extraction en cours », « Encore une gorgée de patience ».

```js
new LithaLoader({ rotateMessages: true, texts: { title: "Envoi du formulaire", loading: "Envoi" } });
```

## Alias

- **Balise `<litha-loader>`** : même élément que `<litha-coffee-loader>` (sous-classe
  enregistrée sous un second nom, `ALIAS_TAG_NAME`).
- **`hide()`** = `close()` ; **`LithaLoader.track()`** = `LithaLoader.wrap()`.

## Progression réelle (`fetch` + `ReadableStream`)

Avec `Content-Length`, la progression suit les octets reçus ; sans lui (réponse compressée,
`Transfer-Encoding: chunked`), le loader reste en mode indéterminé (`mode: "auto"`).

```js
async function fetchWithProgress(url) {
  const loader = new LithaLoader({ exit: "instant" }); // mode "auto"
  loader.show();
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const total = Number(response.headers.get("Content-Length")) || 0;
    if (!response.body || total === 0) {
      const blob = await response.blob(); // taille inconnue : indéterminé
      loader.finish();
      return blob;
    }
    const reader = response.body.getReader();
    const chunks = [];
    for (let received = 0; ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      loader.setProgress(Math.min(99, (received / total) * 100));
    }
    loader.finish(); // disparaît tout de suite (exit: "instant")
    return new Blob(chunks);
  } catch (error) {
    loader.fail();
    throw error;
  }
}
```

Pour une requête cross-origin, le serveur doit exposer `Content-Length`
(`Access-Control-Expose-Headers`), sinon l'en-tête est invisible et le mode reste indéterminé.

## Exemples

### HTML seul

```html
<script type="module">
  import "https://cdn.jsdelivr.net/npm/@brahimelghalawi/litha-coffee-loader/dist/litha-coffee-loader.js";
</script>

<litha-coffee-loader id="loader" auto-close mode="determinate"></litha-coffee-loader>

<script type="module">
  const loader = document.getElementById("loader");
  loader.addEventListener("litha-ready", () => console.log("Bon café !"));
  loader.show();
  loader.setProgress(60);
  loader.setProgress(100); // appelle finish()
</script>
```

### JavaScript avec `LithaLoader`

```js
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

const loader = new LithaLoader({
  autoClose: true,
  lang: "fr",
  messages: ["Préparation de vos données…"],
  theme: { primary: "#275A39" },
  onReady: () => console.log("Bon café !"),
});
loader.show();
loader.setProgress(60);
loader.finish();
```

### `wrap()`

```js
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

// Usage le plus simple
const data = await LithaLoader.wrap(fetch("/api/data").then((r) => r.json()));

// Attendre la fermeture de la fenêtre avant de continuer
await LithaLoader.wrap(saveForm(), { waitForClose: true, autoClose: true });

// Erreur propagée : l'état « erreur » s'affiche et la promesse est rejetée
try {
  await LithaLoader.wrap(fetch("/api/ko").then((r) => { if (!r.ok) throw new Error(r.statusText); }));
} catch (error) {
  console.error(error);
}
```

### CDN (IIFE)

```html
<script src="https://cdn.jsdelivr.net/npm/@brahimelghalawi/litha-coffee-loader"></script>
<script>
  // global : LithaCoffeeLoader
  const { LithaLoader } = LithaCoffeeLoader;
  LithaLoader.wrap(fetch("/api/data"));
</script>
```

L'URL sans chemin sert le fichier du champ `jsdelivr` de `package.json`
(`dist/litha-coffee-loader.iife.js`). En production, figer la version :
`…/@brahimelghalawi/litha-coffee-loader@0.1.0`.

### Adaptateurs React, Vue et Angular

Trois points d'entrée séparés, très fins (moins de 1 Ko gzip chacun), pour lier un
`LithaLoader` au cycle de vie d'un composant. Le framework est une `peerDependency`
**facultative** : le paquet principal n'en dépend jamais, et un projet sans React n'installe
rien de plus.

| Import | Exports |
|---|---|
| `@brahimelghalawi/litha-coffee-loader/react` | `useLithaLoader(options)` (même instance à chaque rendu, `destroy()` au démontage) ; composant `<LithaCoffeeLoader>` (attributs en camelCase, `messages`/`theme`/`texts`, `onShow`…`onClose`) |
| `@brahimelghalawi/litha-coffee-loader/vue` | `useLithaLoader(options)` (dans `setup()`, `destroy()` au démontage) ; `isLithaElement(tag)` pour `compilerOptions.isCustomElement` |
| `@brahimelghalawi/litha-coffee-loader/angular` | `injectLithaLoader(options)` (contexte d'injection, `destroy()` avec `DestroyRef`), sans décorateur |

```jsx
import { useLithaLoader } from "@brahimelghalawi/litha-coffee-loader/react";

function Products() {
  const loader = useLithaLoader({ exit: "instant" });
  const load = () => loader.track(fetch("/api/products").then((r) => r.json())).then(setItems);
  return <button onClick={load}>Charger</button>;
}
```

```ts
// Vue (setup)
import { useLithaLoader } from "@brahimelghalawi/litha-coffee-loader/vue";
const loader = useLithaLoader({ exit: "instant" });
const items = await loader.track(fetch("/api/products").then((r) => r.json()));
```

```ts
// Angular (composant ou service)
import { injectLithaLoader } from "@brahimelghalawi/litha-coffee-loader/angular";
export class ProductsComponent {
  private loader = injectLithaLoader({ exit: "instant" });
  load() { return this.loader.track(fetch("/api/products").then((r) => r.json())); }
}
```

**TypeScript et JSX** : `dist/index.d.ts` déclare les balises dans `HTMLElementTagNameMap`
(utilisé par Angular, `document.createElement` et `querySelector`). Pour React (18 et 19), les
types JSX de `<litha-coffee-loader>` et `<litha-loader>` (attributs, `messages`, `theme`,
`texts`, événements `onlitha-*`) sont activés par un import de types seul, sans code chargé :

```ts
import type {} from "@brahimelghalawi/litha-coffee-loader/react";
```

Projets complets et minimaux : `examples/` (React 18, React 19, Vue 3, Angular, Svelte 5,
HTML seul).

Les exemples suivants utilisent la balise directement, sans adaptateur.

### React

Avant React 19, les propriétés objet (`messages`, `theme`) et les événements passent par une
`ref`. Cette écriture fonctionne aussi avec React 19.

```jsx
import { useEffect, useRef } from "react";
import "@brahimelghalawi/litha-coffee-loader";

export function CoffeeLoader({ onReady }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    el.messages = ["Chargement de vos données…"];
    el.theme = { primary: "#275A39" };
    el.addEventListener("litha-ready", onReady);
    return () => el.removeEventListener("litha-ready", onReady);
  }, [onReady]);

  return <litha-coffee-loader ref={ref} auto-close lang="fr" />;
}
```

Pour le cas courant, `LithaLoader.wrap()` dans un gestionnaire d'événement évite toute
balise : `await LithaLoader.wrap(fetchData())`.

### Vue

```vue
<script setup>
import "@brahimelghalawi/litha-coffee-loader";
const messages = ["Chargement de vos données…"];
const onReady = () => console.log("Bon café !");
</script>

<template>
  <litha-coffee-loader auto-close lang="fr" :messages.prop="messages" @litha-ready="onReady" />
</template>
```

Déclarer la balise comme élément personnalisé dans la configuration du compilateur Vue :
`compilerOptions.isCustomElement: (tag) => tag.startsWith("litha-")`.

### Angular

```ts
import { Component, CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";
import "@brahimelghalawi/litha-coffee-loader";

@Component({
  selector: "app-coffee-loader",
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <litha-coffee-loader auto-close lang="fr" [messages]="messages" (litha-ready)="onReady()">
    </litha-coffee-loader>
  `,
})
export class CoffeeLoaderComponent {
  messages = ["Chargement de vos données…"];
  onReady() { console.log("Bon café !"); }
}
```

Ces exemples n'ajoutent aucune dépendance d'exécution au paquet.

## Fonctionnalités non définies

- **Easter egg (F17)** et **langue arabe (F15)** : décisions ouvertes ; aucune API pour
  l'instant.
