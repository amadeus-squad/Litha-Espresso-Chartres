# litha-coffee-loader

**Un indicateur de chargement en forme de machine à café Litha Espresso, qui remplit un verre de
café dans une fenêtre modale pendant vos requêtes.**

[![npm](https://img.shields.io/npm/v/@brahimelghalawi/litha-coffee-loader?color=005C35)](https://www.npmjs.com/package/@brahimelghalawi/litha-coffee-loader)
[![taille gzip](https://img.shields.io/bundlephobia/minzip/@brahimelghalawi/litha-coffee-loader?label=gzip&color=005C35)](https://bundlephobia.com/package/@brahimelghalawi/litha-coffee-loader)
[![licence MIT](https://img.shields.io/badge/licence-MIT-005C35)](LICENSE)

<!-- GIF enregistré à partir du composant réel (build IIFE, Chrome, 15 images/s). -->
<p align="center">
  <img src="docs/litha-coffee-loader.gif" width="320" alt="La machine Litha Espresso remplit un verre de café ; l'écran affiche le pourcentage puis fait défiler un message, et la fenêtre affiche « Bon café ☕ »." />
</p>

> **English summary.** `litha-coffee-loader` is a dependency-free Web Component and JavaScript
> library. While your app loads data, it shows an animated espresso machine filling a glass of
> coffee in a native modal `<dialog>`. Wrap any promise in one line,
> `await LithaLoader.wrap(fetch(url))`, or drop the `<litha-coffee-loader>` tag into any page
> (npm or CDN). It is accessible (focus, keyboard, screen-reader announcements, reduced motion,
> WCAG AA contrast), responsive, dark-mode aware and SSR-safe. You can theme it with CSS
> variables and `::part()`. It is about 13 KB gzipped, with texts in French and English.

[Démo en ligne](DEMO_URL) · [Documentation de l'API](docs/api.md) ·
[Exemple HTML sans build](examples/plain-html/index.html)

---

## Sommaire

- [Démarrage en 30 secondes](#démarrage-en-30-secondes)
- [Comment ça marche](#comment-ça-marche)
- [Référence de l'API](#référence-de-lapi)
- [`LithaLoader.wrap()`](#lithaloaderwrap)
- [Personnalisation](#personnalisation)
- [Accessibilité](#accessibilité)
- [Thème sombre, responsive et SSR](#thème-sombre-responsive-et-ssr)
- [Frameworks](#frameworks)
- [Performance et taille](#performance-et-taille)
- [Navigateurs pris en charge](#navigateurs-pris-en-charge)
- [Liens, licence et crédits](#liens-licence-et-crédits)

## Démarrage en 30 secondes

### Avec npm : une ligne autour de n'importe quelle requête

```bash
npm install @brahimelghalawi/litha-coffee-loader
```

```js
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

const data = await LithaLoader.wrap(fetch("/api/data").then((r) => r.json()));
```

La fenêtre s'affiche pendant la requête (rien si elle dure moins de 300 ms). Elle passe ensuite
à « Bon café ☕ » ou à l'état erreur, puis se ferme. La promesse renvoie le résultat de la
requête, ou elle est rejetée avec son erreur.

### Avec une balise `<script>` (CDN, sans build)

```html
<script src="https://cdn.jsdelivr.net/npm/@brahimelghalawi/litha-coffee-loader/dist/litha-coffee-loader.iife.js"></script>
<script>
  const { LithaLoader } = LithaCoffeeLoader; // global du build IIFE
  LithaLoader.wrap(fetch("/api/data"), { autoClose: true });
</script>
```

En production, figez la version : `…/litha-coffee-loader@0.1.0/dist/litha-coffee-loader.iife.js`.

### Avec la balise HTML

```html
<litha-coffee-loader id="loader" lang="fr" drink="cappuccino" auto-close></litha-coffee-loader>

<script type="module">
  import "@brahimelghalawi/litha-coffee-loader";
  const loader = document.getElementById("loader");
  loader.show();
  loader.setProgress(60);
  loader.finish(); // ou loader.fail()
</script>
```

Exemple complet sans outil de build : [`examples/plain-html/index.html`](examples/plain-html/index.html).

## Comment ça marche

1. **Démarrage** : la machine verte s'allume (le voyant clignote) et l'écran LCD affiche le pourcentage.
2. **Coulée** : le filet coule et le verre se remplit (café, crème, bulles). Les grains et l'eau du
   réservoir baissent ; l'écran fait défiler le message une fois.
3. **Café prêt** : le verre rebondit et la vapeur monte. « Bon café ☕ » s'affiche, puis
   « Prêt à être dégusté ».
4. **Erreur** : le filet s'arrête et une petite flaque apparaît. « Oups, le café a débordé… Le
   chargement a échoué. » s'affiche en ambre, sans effet alarmant.
5. **Fermeture** : fondu, automatique (`auto-close`) ou par le bouton « Fermer ».

Anti-flash : rien ne s'affiche si l'opération se termine avant `show-delay` (300 ms). Une fois
affichée, la fenêtre reste visible au moins `min-duration` (1 s).

## Référence de l'API

Référence complète et cas limites : [`docs/api.md`](docs/api.md).

### Attributs de `<litha-coffee-loader>`

| Attribut | Valeurs | Défaut | Rôle |
|---|---|---|---|
| `progress` | 0–100 | `0` | Progression ; bornée, elle ne recule jamais dans un même chargement. |
| `mode` | `auto` \| `determinate` \| `indeterminate` | `auto` | `auto` : indéterminé jusqu'au premier `setProgress()`. Indéterminé : remplissage lent jusqu'à 90 %. |
| `open` | booléen | absent | Reflète la visibilité ; l'ajouter appelle `show()`, le retirer appelle `close()`. |
| `show-delay` | ms | `300` | Délai avant l'affichage (anti-flash). |
| `min-duration` | ms | `1000` | Durée minimale d'affichage. |
| `ready-duration` | ms | `1600` | Durée de l'état final (prêt ou erreur) avant la fermeture automatique. |
| `auto-close` | booléen | absent | Fermeture automatique ; sinon, un bouton « Fermer » apparaît à l'état final. |
| `dismissible` | booléen | absent | Échap autorisé pendant le chargement (`litha-cancel`). |
| `lang` | `fr` \| `en` | `fr` | Langue des textes. |
| `drink` | `espresso` \| `long` \| `cappuccino` | `espresso` | Boisson dans le verre. |
| `sound` | booléen | absent | Sons courts et doux synthétisés par la Web Audio API (voir [Son](#son)). |

### Propriétés

Chaque attribut a une propriété en camelCase (`showDelay`, `autoClose`…). Trois propriétés
n'ont pas d'attribut :

| Propriété | Type | Défaut | Rôle |
|---|---|---|---|
| `messages` | `string[]` | `[]` | Le premier message remplace le message par défaut de l'écran LCD. |
| `defaultMessages` | `boolean` | `true` | `false` : pas de message par défaut (pourcentage seul). |
| `theme` | `LithaTheme` | `{}` | Objet converti en variables `--litha-*`. |

### Méthodes (élément et `LithaLoader`)

| Méthode | Rôle |
|---|---|
| `show()` | Démarre un chargement (après `show-delay`). Sans effet pendant un chargement. Pendant l'état final ou la fermeture, il remplace le chargement en cours (`"replaced"`). |
| `setProgress(n)` | Fixe la progression (0–100) ; 100 appelle `finish()`. |
| `finish()` | Remplit le verre et affiche l'état « Bon café ☕ ». |
| `fail(message?)` | Affiche l'état erreur, avec le message par défaut ou `message`. |
| `close()` | Ferme la fenêtre en fondu (`reason: "api"`). |
| `destroy()` | `LithaLoader` seulement : retire l'élément et ses listeners, sans événement. |
| `LithaLoader.wrap(operation, options?)` | Méthode statique : affiche le loader autour d'une opération (voir plus bas). |

### Options de `new LithaLoader(options)` et de `wrap()`

| Option | Type | Défaut |
|---|---|---|
| `mode`, `showDelay`, `minDuration`, `readyDuration`, `autoClose`, `dismissible`, `lang`, `drink`, `sound` | comme les attributs | comme les attributs |
| `theme` | `LithaTheme` | `{}` |
| `messages` | `string[]` | `[]` |
| `defaultMessages` | `boolean` | `true` |
| `waitForClose` | `boolean` (`wrap()` seulement, propre à chaque appel) | `false` |
| `onShow`, `onReady`, `onError`, `onCancel`, `onClose` | callbacks (voir ci-dessous) | — |

`new LithaLoader()` ne touche pas au DOM : l'élément est créé dans `document.body` au premier
`show()`, puis retiré après la fermeture.

### Callbacks

Ils sont appelés **en plus** des événements DOM.

| Callback | Appelé avec | Argument |
|---|---|---|
| `onShow()` | `litha-show` | — |
| `onReady()` | `litha-ready` | — |
| `onError(error)` | `litha-error` | `detail.error` |
| `onCancel()` | `litha-cancel` | — |
| `onClose(reason)` | `litha-close` | `detail.reason` |

### Événements DOM

Ce sont des `CustomEvent` avec `bubbles: true` et `composed: true` : on peut les écouter sur
`document`.

| Événement | Moment | `detail` |
|---|---|---|
| `litha-show` | La fenêtre devient visible. | — |
| `litha-progress` | Nouvelle valeur (déterminé) ; nouveau pourcentage entier (indéterminé ou auto). | `{ progress }` |
| `litha-ready` | Le café est prêt. | — |
| `litha-error` | `fail()`, ou rejet d'une opération de `wrap()`. | `{ error }` |
| `litha-cancel` | Échap pendant le chargement, avec `dismissible`. | — |
| `litha-close` | Fermeture, ou chargement terminé sans affichage. | `{ reason }` |

### Raisons de fermeture (`LithaCloseReason`)

| `reason` | Cas |
|---|---|
| `"auto"` | Fermeture automatique (`auto-close`). |
| `"user"` | Bouton « Fermer », ou Échap à l'état final. |
| `"cancel"` | Échap pendant le chargement, avec `dismissible`. |
| `"api"` | `close()`, ou retrait de l'attribut `open`. |
| `"replaced"` | Un nouveau chargement (`show()` ou `wrap()`) a remplacé celui-ci. |
| `"early"` | `finish()` ou `fail()` avant `show-delay` : rien n'a été affiché. |

Chaque chargement affiché émet exactement un `litha-show` et un `litha-close`. Retirer
l'élément du DOM nettoie tout et n'émet aucun événement.

## `LithaLoader.wrap()`

```ts
LithaLoader.wrap<T>(operation: PromiseLike<T> | T, options?: LithaLoaderOptions): Promise<T>
```

- **Résultat et erreur** : la promesse renvoyée se règle **dès la fin de l'opération**, avec son
  résultat ou son erreur ; la fenêtre termine son animation par-dessus la page. Avec
  `waitForClose: true`, elle se règle après la fermeture.
- **Erreurs** : un rejet affiche l'état erreur avec le message par défaut, jamais le texte
  technique de l'erreur. La raison du rejet est transmise à `onError` et dans `detail.error`.
- **Anti-flash** : rien ne s'affiche si l'opération se termine avant `show-delay`.
- **Appels simultanés** : ils partagent **une seule fenêtre**. Elle passe à l'état final quand
  la dernière opération se termine : « erreur » si au moins une a échoué (le premier échec est
  transmis), sinon « prêt ». Chaque promesse se règle avec son propre résultat. Les options du
  premier appel s'appliquent, sauf `waitForClose`, propre à chaque appel.
- **Remplacement** : un `wrap()` pendant l'état final ou la fermeture remplace le chargement
  en cours, sans `show-delay`.
- **Annulation** : Échap avec `dismissible` ferme la fenêtre, mais n'interrompt pas l'opération.

```js
// Plusieurs requêtes, une seule fenêtre.
const [user, orders] = await Promise.all([
  LithaLoader.wrap(fetch("/api/user").then((r) => r.json())),
  LithaLoader.wrap(fetch("/api/orders").then((r) => r.json())),
]);

// Attendre la fermeture avant de naviguer.
await LithaLoader.wrap(saveForm(), { autoClose: true, waitForClose: true });
```

## Personnalisation

### Variables CSS `--litha-*`

```css
litha-coffee-loader {
  --litha-primary: #005c35;   /* machine, bouton « Fermer » */
  --litha-bg: #fffaf0;        /* fond de la fenêtre */
  --litha-coffee: #4a2c1a;    /* café */
  --litha-font: "Inter", system-ui, sans-serif;
}
```

| Variables | Rôle |
|---|---|
| `--litha-primary`, `--litha-primary-deep`, `--litha-primary-hi`, `--litha-on-primary` | Machine, étiquette du verre, liserés, texte sur la machine |
| `--litha-ink`, `--litha-gold`, `--litha-steel`, `--litha-glass` | Contours, liseré doré, tête de groupe, verre |
| `--litha-bg`, `--litha-text`, `--litha-muted`, `--litha-backdrop` | Fenêtre, textes, fond derrière la fenêtre |
| `--litha-lcd`, `--litha-lcd-text`, `--litha-lcd-error`, `--litha-power-light` | Écran LCD et voyant |
| `--litha-coffee`, `--litha-coffee-long`, `--litha-crema`, `--litha-milk-foam`, `--litha-cocoa` | Boissons |
| `--litha-success`, `--litha-error`, `--litha-focus` | « Bon café ☕ », message d'erreur, anneau de focus |
| `--litha-font`, `--litha-font-mono` | Polices (polices système par défaut, aucune police externe) |

Valeurs par défaut et contrastes : [`docs/design.md`](docs/design.md).

### `::part()`

Six parties sont exposées : `dialog`, `machine`, `glass`, `coffee`, `message` (texte défilant de
l'écran) et `close-button`.

```css
litha-coffee-loader::part(dialog) { border-radius: 8px; }
litha-coffee-loader::part(close-button) { text-transform: uppercase; }
```

### Option `theme`

Chaque clé en camelCase devient une variable `--litha-*` sur l'élément :

```js
new LithaLoader({ theme: { primary: "#1f3a5f", onPrimary: "#ffffff", milkFoam: "#fff7ec" } });
```

### Boissons, langues et message

```js
LithaLoader.wrap(fetchData(), {
  drink: "cappuccino",                          // "espresso" (défaut), "long", "cappuccino"
  lang: "en",                                   // "fr" (défaut) ou "en"
  messages: ["Préparation de votre commande…"], // remplace le message de l'écran LCD
});
```

- Message par défaut : « Le café infuse, vos données aussi. » / « The coffee is brewing, and so
  is your data. ». Avec `defaultMessages: false`, l'écran n'affiche que le pourcentage.
- Les quatre engagements de Litha Espresso sont fournis, en français et en anglais :

```js
import { CSR_MESSAGES } from "@brahimelghalawi/litha-coffee-loader";
LithaLoader.wrap(fetchData(), { messages: [CSR_MESSAGES.fr[0]] });
// « Litha Espresso torréfie son café aux granulés de bois. »
```

### Son

Désactivé par défaut. Avec l'attribut `sound` (ou l'option `sound: true`), le loader joue des
sons courts et doux, synthétisés par la Web Audio API (aucun fichier audio) et calés sur
l'animation : un petit déclic à l'allumage du voyant, un broyage grave quand les grains
descendent, un filet continu pendant la coulée, un « ding » à deux notes avec la vapeur, ou un
« bloop » grave en cas d'erreur.

```js
LithaLoader.wrap(fetchData(), { sound: true });
```

- L'`AudioContext` n'est créé qu'à l'affichage (jamais à l'import, donc compatible SSR) et il
  est fermé à la fermeture ; plus rien ne joue ensuite.
- Les navigateurs bloquent le son tant que l'utilisateur n'a pas interagi avec la page : le
  loader reste alors silencieux, sans erreur, et l'affichage n'est jamais retardé. Un clic sur
  un lien ou un bouton avant le chargement suffit.
- Avec `prefers-reduced-motion: reduce`, les sons restent, sauf le broyage.

## Accessibilité

- **Fenêtre modale native** : `<dialog>` ouvert avec `showModal()`. Le navigateur rend la page
  inerte, place le focus et le restaure à la fermeture. La fenêtre a un titre accessible et une
  description (le message de l'écran LCD, exposé une seule fois).
- **Clavier** : Échap est bloqué pendant le chargement (sauf avec `dismissible`) et ferme la
  fenêtre à l'état final. Sans `auto-close`, le bouton « Fermer » (au moins 44 × 44 px) reçoit
  le focus.
- **Lecteurs d'écran** : `role="progressbar"`, avec `aria-valuenow` et `aria-valuetext`
  (« Remplissage : 60 % ») en mode déterminé uniquement. Annonces polies aux paliers 25, 50 et
  75 % (une fois chacun), à l'état prêt et à l'état erreur ; jamais à chaque pour cent.
- **Mouvements réduits** (`prefers-reduced-motion: reduce`) : aucune boucle (vibration, vagues,
  bulles, vapeur), pas de défilement sur l'écran LCD (alternance avec un message court), textes
  sans grossissement, fondu supprimé.
- **Contrastes WCAG AA** dans les deux thèmes (texte ≥ 4,5:1, éléments graphiques ≥ 3:1).

## Thème sombre, responsive et SSR

- **Thème sombre** : il suit `prefers-color-scheme`. Pour le forcer :
  `litha-coffee-loader { color-scheme: dark; }` (ou `light`).
- **Responsive** : dès 320 px de large. En paysage de faible hauteur (ex. 640 × 360), la
  machine et le texte passent côte à côte ; aucun défilement horizontal.
- **Isolation** : Shadow DOM, aucun style global, aucun listener sur `document` ou `window`.
  Les styles hérités du site (police, `letter-spacing`, `fill`, `stroke`…) n'atteignent pas le
  composant. La fenêtre s'ouvre dans la couche supérieure : aucun conflit de `z-index`.
- **SSR** (Next.js, Nuxt, Angular SSR…) : l'import ne touche ni `window` ni `document`, et la
  balise n'est enregistrée que dans un navigateur. Côté serveur, `new LithaLoader()` et ses
  méthodes sont sans effet, et `wrap()` renvoie l'opération telle quelle. Avec l'App Router de
  Next.js, utilisez-le dans un composant client (`"use client"`).
- **TypeScript** : les types sont inclus (`LithaLoaderOptions`, `LithaCloseReason`,
  `LithaTheme`…). La balise et les événements sont typés dans `HTMLElementTagNameMap` et
  `HTMLElementEventMap`.

## Frameworks

Aucun adaptateur ni dépendance supplémentaire : `LithaLoader.wrap()` fonctionne partout, et la
balise est un Web Component standard.

### JavaScript seul

```js
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

button.addEventListener("click", async () => {
  const data = await LithaLoader.wrap(fetch("/api/data").then((r) => r.json()), { autoClose: true });
  render(data);
});
```

### React

```jsx
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

export function LoadButton({ onData }) {
  const load = async () => onData(await LithaLoader.wrap(fetchData(), { autoClose: true }));
  return <button onClick={load}>Charger</button>;
}
```

Avec la balise : **avant React 19**, les propriétés objet (`messages`, `theme`) et les
événements passent par une `ref`. Cette écriture fonctionne aussi avec React 19.

```jsx
import { useEffect, useRef } from "react";
import "@brahimelghalawi/litha-coffee-loader";

export function CoffeeLoader({ onReady }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.messages = ["Chargement de vos données…"];
    el.addEventListener("litha-ready", onReady);
    return () => el.removeEventListener("litha-ready", onReady);
  }, [onReady]);
  return <litha-coffee-loader ref={ref} auto-close lang="fr" />;
}
```

### Vue 3

```vue
<script setup>
import { ref } from "vue";
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

const data = ref(null);
const messages = ["Chargement de vos données…"];
const load = async () => { data.value = await LithaLoader.wrap(fetchData(), { autoClose: true }); };
const onReady = () => console.log("Bon café !");
</script>

<template>
  <button @click="load">Charger</button>
  <!-- ou la balise : -->
  <litha-coffee-loader auto-close lang="fr" :messages.prop="messages" @litha-ready="onReady" />
</template>
```

Déclarez la balise comme élément personnalisé :
`compilerOptions.isCustomElement: (tag) => tag.startsWith("litha-")`.

### Angular

```ts
import { Component, CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

@Component({
  selector: "app-coffee",
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <button (click)="load()">Charger</button>
    <litha-coffee-loader auto-close lang="fr" [messages]="messages" (litha-ready)="onReady()"></litha-coffee-loader>
  `,
})
export class CoffeeComponent {
  data: unknown = null;
  messages = ["Chargement de vos données…"];
  async load() { this.data = await LithaLoader.wrap(fetchData(), { autoClose: true }); }
  onReady() { console.log("Bon café !"); }
}
```

### Svelte

```svelte
<script>
  import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";
  let data = $state(null);
  async function load() {
    data = await LithaLoader.wrap(fetchData(), { autoClose: true });
  }
</script>

<button onclick={load}>Charger</button>
<!-- ou la balise (Svelte transmet les tableaux comme propriétés) : -->
<litha-coffee-loader auto-close lang="fr" messages={["Chargement de vos données…"]}></litha-coffee-loader>
```

Exemple écrit pour Svelte 5. Avec Svelte 4 : `on:click={load}` et `let data = null`.

### HTML seul

Voir [Avec une balise `<script>`](#avec-une-balise-script-cdn-sans-build) et
[`examples/plain-html/index.html`](examples/plain-html/index.html).

## Performance et taille

Mesures faites dans Chrome sur le build minifié (détail et méthode :
[`docs/design.md`](docs/design.md#performance)).

| Mesure | Résultat |
|---|---|
| Taille gzip | **12,9 Ko** (ESM et IIFE), zéro dépendance |
| Fluidité, chargement complet | 59 à 61 images/s, aucune image au-delà de 25 ms, aucune tâche longue |
| CPU ralenti 4 × (mobile moyen) | 60 images/s une fois la page utilisée ; au tout premier affichage, une tâche de 41 à 57 ms |
| Travail par image | ≈ 3 ms sur 16,7 (style, mise en page SVG, peinture) |
| Animations | `transform` et `opacity` uniquement ; SVG dessiné à la main, aucune image ni police externe |
| Après 2 × 100 chargements | 0 élément, timer, `requestAnimationFrame`, animation ou listener restant ; mémoire stable |

## Navigateurs pris en charge

Navigateurs récents : **Chrome et Edge ≥ 111, Firefox ≥ 113, Safari ≥ 16.2** (macOS et iOS).
Ces versions sont requises pour `<dialog>`, `color-mix()`, `dvh` et les champs privés
JavaScript. Le fondu d'ouverture utilise `@starting-style` (Chrome 117, Safari 17.5,
Firefox 129) ; sans lui, la fenêtre apparaît sans fondu. Le thème sombre automatique utilise
`light-dark()` ; sans lui, le thème clair s'applique. Le comportement natif du `<dialog>` se
vérifie à la main dans Chrome, Firefox et Safari.

## Liens, licence et crédits

- **Démo en ligne** : [DEMO_URL](DEMO_URL), un café fictif dont chaque page se charge avec le loader.
- **Code source** : [github.com/brahimelghalawi/Litha-Espresso-Chartres](https://github.com/brahimelghalawi/Litha-Espresso-Chartres)
- **Documentation** :
  - [`docs/api.md`](docs/api.md) : API complète ;
  - [`docs/design.md`](docs/design.md) : dessin, animations, palette, contrastes, performance ;
  - [`docs/architecture.md`](docs/architecture.md) : couches, cycle de vie, SSR ;
  - [`docs/cahier-des-charges.md`](docs/cahier-des-charges.md) : exigences et critères d'acceptation.
- **Développement** : `npm install`, `npm run dev` (démo), `npm test`, `npm run build`, `npm run size`.
- **Licence** : [MIT](LICENSE).
- **Crédits** : réalisé pour la Nuit de l'Info 2026, défi « Litha Coffee Loading ».
  « Litha Espresso » est le nom du partenaire du défi. Aucun logo officiel n'est reproduit, et
  le vert `#005C35` est une approximation, pas une couleur officielle. La machine est un dessin
  original. Les messages sur l'entreprise se limitent aux quatre engagements fournis par le
  défi.
