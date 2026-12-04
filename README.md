# litha-coffee-loader

**Un indicateur de chargement en forme de machine à café Litha Espresso : pendant vos requêtes, elle remplit un verre de café dans une fenêtre modale accessible.**

<p align="center">
  <img src="https://raw.githubusercontent.com/brahimelghalawi/Litha-Espresso-Chartres/main/docs/demo.gif" width="260" alt="La machine Litha Espresso remplit un verre de café ; « Chargement » et le pourcentage s'affichent dessous, puis « Bon café ☕ » apparaît avec la vapeur." />
</p>

[Démo en ligne](https://brahimelghalawi.github.io/Litha-Espresso-Chartres/) · [Paquet npm](https://www.npmjs.com/package/@brahimelghalawi/litha-coffee-loader) · [Code source](https://github.com/brahimelghalawi/Litha-Espresso-Chartres) · [Documentation de l'API](docs/api.md) · [Exemple HTML sans build](examples/plain-html/index.html)

Web Component sans dépendance, avec une classe JavaScript au-dessus : modes déterminé,
indéterminé et automatique, `wrap(promise)` en une ligne, anti-flash, états « prêt » et
« erreur », thème sombre, mouvements réduits, français et anglais.

## Sommaire

- [Installation](#installation)
- [Démarrage rapide](#démarrage-rapide)
- [Progression réelle](#progression-réelle-fetch--readablestream)
- [API](#api)
- [Personnalisation](#personnalisation)
- [Accessibilité](#accessibilité)
- [Frameworks](#frameworks)
- [SSR](#ssr)
- [Taille et performance](#taille-et-performance)
- [Démo](#démo)
- [Engagements de Litha Espresso](#engagements-de-litha-espresso)
- [Licence](#licence)

## Installation

### npm

```bash
npm install @brahimelghalawi/litha-coffee-loader
```

### CDN (jsDelivr)

Module ESM, sans outil de build :

```html
<script type="module">
  import { LithaLoader } from "https://cdn.jsdelivr.net/npm/@brahimelghalawi/litha-coffee-loader/dist/litha-coffee-loader.js";

  const data = await LithaLoader.wrap(fetch("/api/produits").then((r) => r.json()));
  console.log(data);
</script>
```

Ou le build IIFE, qui expose la variable globale `LithaCoffeeLoader` :

```html
<script src="https://cdn.jsdelivr.net/npm/@brahimelghalawi/litha-coffee-loader/dist/litha-coffee-loader.iife.js"></script>
<script>
  const { LithaLoader } = LithaCoffeeLoader; // variable globale du build IIFE
  LithaLoader.wrap(fetch("/api/produits"));
</script>
```

En production, fixez la version dans l'URL :
`https://cdn.jsdelivr.net/npm/@brahimelghalawi/litha-coffee-loader@1/dist/litha-coffee-loader.js` (dernière 1.x).

## Démarrage rapide

### HTML

L'import enregistre la balise `<litha-coffee-loader>` (alias : `<litha-loader>`).

```html
<litha-coffee-loader id="loader" mode="determinate" auto-close></litha-coffee-loader>

<script type="module">
  import "@brahimelghalawi/litha-coffee-loader";

  const loader = document.getElementById("loader");
  loader.addEventListener("litha-ready", () => console.log("Bon café !"));
  loader.show();
  loader.setProgress(40);
  setTimeout(() => loader.setProgress(100), 1500); // 100 % appelle finish()
</script>
```

### JavaScript

`new LithaLoader()` ne touche pas au DOM : l'élément est créé au premier `show()`, puis retiré
après la fermeture.

```js
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

const loader = new LithaLoader({
  autoClose: true,
  onReady: () => console.log("Bon café !"),
  onClose: (reason) => console.log("Fenêtre fermée :", reason),
});

loader.show();
try {
  await enregistrer(); // votre traitement
  loader.finish();
} catch {
  loader.fail("L'enregistrement a échoué.");
}
```

### `wrap(promise)`

Une ligne autour de n'importe quelle opération asynchrone. Rien ne s'affiche si elle se
termine avant 300 ms (`show-delay`). Plusieurs `wrap()` simultanés partagent une seule fenêtre.

```js
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

// Renvoie le résultat de la requête, ou propage son erreur (l'état « erreur » s'affiche).
const produits = await LithaLoader.wrap(fetch("/api/produits").then((r) => r.json()));
console.log(produits);

// Attendre la fermeture de la fenêtre avant de continuer.
await LithaLoader.wrap(enregistrer(), { autoClose: true, waitForClose: true });
console.log("Enregistré, fenêtre fermée.");
```

## Progression réelle (`fetch` + `ReadableStream`)

Avec l'en-tête `Content-Length`, la progression suit les octets reçus. Sans lui (réponse
compressée ou envoyée par morceaux), le loader reste en mode indéterminé : remplissage lent,
plafonné à 90 %.

```js
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

// Progression réelle si Content-Length est connu, sinon mode indéterminé.
async function fetchWithProgress(url) {
  const loader = new LithaLoader({ autoClose: true }); // mode "auto"
  loader.show();
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const total = Number(response.headers.get("Content-Length")) || 0;
    if (!response.body || total === 0) {
      const blob = await response.blob(); // taille inconnue : le loader reste indéterminé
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
    loader.finish();
    return new Blob(chunks);
  } catch (error) {
    loader.fail();
    throw error;
  }
}

const photo = await fetchWithProgress("https://upload.wikimedia.org/wikipedia/commons/4/45/A_small_cup_of_coffee.JPG");
console.log(`${photo.size} octets reçus`);
```

Pour une requête vers un autre domaine, le serveur doit autoriser CORS ; sinon la requête
échoue et le loader passe à l'état erreur.

## API

Référence complète, avec les cas limites : [`docs/api.md`](docs/api.md). Les tableaux
ci-dessous en sont la copie exacte.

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
| `sound` | booléen | absent | Sons courts et doux synthétisés par la Web Audio API (F18), sans fichier audio. Désactivés par défaut ; pris en compte au prochain affichage. Voir [Son](docs/api.md#son-f18). |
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
| `texts` | `Partial<LithaTexts>` | `{}` | — (propriété uniquement) : remplace les textes affichés (voir [Textes](docs/api.md#textes-texts)). |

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

### Classe `LithaLoader`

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
| `texts` | `Partial<LithaTexts>` | `{}` | Textes affichés (voir [Textes](docs/api.md#textes-texts)). |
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

## Personnalisation

### Variables CSS `--litha-*`

À définir sur la balise (ou sur un ancêtre). Ce sont des **valeurs par défaut à ajuster** :
le vert est une approximation, jamais présenté comme la couleur officielle de Litha Espresso.
Les variables marquées d'une valeur sombre changent automatiquement avec
`prefers-color-scheme`.

| Variable | Clair (défaut) | Sombre | Rôle |
|---|---|---|---|
| `--litha-primary` | `#275A39` | — | Machine, plateau, bouton « Fermer », étiquette du verre |
| `--litha-primary-deep` | `#275A39` | — | Lettres de l'étiquette vers les bords du verre |
| `--litha-primary-hi` | `#88A492` | — | Liserés clairs de la tête et du plateau |
| `--litha-on-primary` | `#FFFFFF` | — | Texte sur `--litha-primary` (nom « Litha Espresso », bouton) |
| `--litha-ink` | `#3A2A22` | `#D8C7B3` | Contours, couvercle de la trémie, porte-filtre, anse du verre |
| `--litha-bg` | `#F7F0DC` | `#221A15` | Halo derrière les textes, pour les garder lisibles sur la page (la fenêtre n'a plus de carte : fond transparent) |
| `--litha-text` | `#3A2A22` | `#F3E9DD` | « Chargement » et ses points |
| `--litha-muted` | `#6B4E3A` | `#D2BFAC` | Sous-titre de l'état prêt |
| `--litha-gold` | `#E1BD8F` | — | Liseré doré de la tête |
| `--litha-steel` | `#968C86` | — | Tête de groupe |
| `--litha-glass` | `rgb(255 255 255/.27)` | `rgb(255 255 255/.1)` | Remplissage transparent du verre |
| `--litha-lcd` | `#161B18` | — | Fond de l'écran LCD |
| `--litha-lcd-text` | `#D4DED7` | — | Texte de l'écran LCD |
| `--litha-lcd-error` | `#F2B35A` | — | « ERROR » sur l'écran LCD |
| `--litha-power-light` | `#D4DED7` | — | Voyant allumé et son halo |
| `--litha-success` | `#275A39` | `#A9BDB0` | Texte « Bon café ☕ » |
| `--litha-error` | `#8F5A1C` | `#E0A050` | Message de l'état erreur (ambre) |
| `--litha-focus` | `#275A39` | `#A9BDB0` | Anneau de focus |
| `--litha-backdrop` | `rgb(58 42 34/.45)` | `rgb(0 0 0/.6)` | Voile de `backdrop="dim"` |
| `--litha-backdrop-blur` | `rgb(247 240 220/.35)` | `rgb(34 26 21/.4)` | Voile clair de `backdrop="blur"` (avec un flou de 6 px) |
| `--litha-coffee` | `#5B3A26` | — | Café (espresso, cappuccino), filet, flaque |
| `--litha-crema` | `#A87452` | `#C99067` | Crème |
| `--litha-coffee-long` | `#7A4E33` | — | Café long |
| `--litha-milk-foam` | `#F3E6D3` | — | Mousse de lait (cappuccino) |
| `--litha-cocoa` | `#6B3F22` | `#8A5A38` | Fine couche de cacao sur la mousse (cappuccino) |
| `--litha-font` | `system-ui,-apple-system,"Segoe UI",Roboto,sans-serif` | — | Pile de polices système (aucune police externe) |
| `--litha-font-mono` | `ui-monospace,Menlo,Consolas,monospace` | — | Police monospace système de l'écran LCD |
| `--litha-size` | `clamp(120px, 18vmin, 200px)` | — | Largeur de la machine (défaut `clamp(120px, 18vmin, 200px)`) |

```css
litha-coffee-loader {
  --litha-primary: #1f4e79;   /* machine et bouton « Fermer » */
  --litha-size: 180px;        /* largeur de la machine */
  --litha-font: "Inter", system-ui, sans-serif;
}

litha-coffee-loader::part(close-button) {
  text-transform: uppercase;
}
```

### `::part()`

Six parties exposées : `dialog`, `machine` (SVG), `glass` (verre), `coffee` (boisson),
`message` (texte défilant de l'écran LCD) et `close-button`.

### Messages, langue, boisson et thème

```js
import { CSR_MESSAGES, LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

const loader = new LithaLoader({
  lang: "fr",                      // "fr" (défaut) ou "en"
  drink: "cappuccino",             // "espresso" (défaut), "long" ou "cappuccino"
  messages: [CSR_MESSAGES.fr[3]],  // remplace le message de l'écran LCD
  theme: { primary: "#1f4e79", milkFoam: "#fff7ec" }, // devient --litha-primary, --litha-milk-foam
  texts: { loading: "Préparation" }, // remplace « Chargement » sous la machine
});
loader.show();
```

- **Message de l'écran LCD** : le pourcentage pendant 1 s, puis le message défile une fois,
  puis le pourcentage revient. Par défaut : « Le café infuse, vos données aussi. ». Le premier
  élément de `messages` le remplace ; `defaultMessages: false` laisse le pourcentage seul.
- **Langue** (`lang`) : `fr` (défaut) ou `en`, appliquée à tous les textes.
- **Boisson** (`drink`) : `espresso` (défaut), `long` (café long) ou `cappuccino` (mousse de
  lait et cacao). Seules les couleurs changent, jamais le minutage.
- **Textes** (`texts`) : `title`, `loading`, `ready`, `readySubtitle`, `error`, `close`,
  `rotating`. Avec `rotateMessages: true`, de courts messages humoristiques remplacent
  « Chargement » toutes les 2 s.
- **Thème** (`theme`) : chaque clé en camelCase devient une variable `--litha-*`.

## Accessibilité

- **Fenêtre modale native** : `<dialog>` ouvert avec `showModal()`, `aria-modal`, titre
  accessible (`aria-labelledby`) et description (le message de l'écran, exposé une seule
  fois). Le navigateur rend la page inerte, place le focus dans la fenêtre et le restaure à la
  fermeture.
- **Clavier** : Échap est bloqué pendant le chargement (sauf avec `dismissible`) et ferme la
  fenêtre à l'état final. Sans `auto-close`, le bouton « Fermer » (au moins 44 × 44 px) reçoit
  le focus.
- **Lecteurs d'écran** : `role="progressbar"` ; `aria-valuenow` et `aria-valuetext`
  (« Remplissage : 60 % ») en mode déterminé uniquement. Annonces polies aux paliers 25, 50 et
  75 %, à l'état prêt et à l'état erreur, jamais à chaque pour cent.
- **Mouvements réduits** (`prefers-reduced-motion: reduce`) : image statique (ni filet, ni
  vapeur, ni bulles, ni vibration), pourcentage écrit sous la machine, pas de défilement sur
  l'écran LCD, pas de fondu.
- **Mode sombre** : suit `prefers-color-scheme` ; `litha-coffee-loader { color-scheme: dark; }`
  (ou `light`) le force.
- **Contrastes WCAG AA** dans les deux thèmes (texte ≥ 4,5:1, éléments graphiques ≥ 3:1).
  Vérifié par axe-core sur la démo, fenêtre ouverte.
- **Responsive** : dès 320 px de large ; en paysage de faible hauteur, la machine et le texte
  passent côte à côte.
- **Son** : désactivé par défaut (`sound`), jamais nécessaire pour comprendre l'état.

## Frameworks

La balise est un Web Component standard, et `LithaLoader.wrap()` fonctionne partout. Aucun
framework n'est requis ni installé. Projets complets et minimaux pour chaque framework :
[`examples/`](examples/README.md).

**TypeScript** : les balises sont déclarées dans `HTMLElementTagNameMap`. Pour typer
`<litha-coffee-loader>` en JSX (React 18 et 19 : attributs, `messages`, `theme`, `texts`,
événements `onlitha-*`), un import de types seul suffit, sans code chargé :

```ts
import type {} from "@brahimelghalawi/litha-coffee-loader/react";
```

### React 18 et avant

Les propriétés objet (`messages`, `theme`) et les événements passent par une `ref`.

```jsx
import { useEffect, useRef } from "react";
import "@brahimelghalawi/litha-coffee-loader";

// React 18 et avant : les propriétés objet et les événements passent par une ref.
export function CoffeeLoader({ messages, onReady }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    el.messages = messages;
    el.addEventListener("litha-ready", onReady);
    el.show();
    return () => el.removeEventListener("litha-ready", onReady);
  }, [messages, onReady]);

  return <litha-coffee-loader ref={ref} mode="determinate" auto-close lang="fr" />;
}
```

### React 19

React 19 transmet les propriétés et les événements (`onlitha-ready`) directement.

```jsx
import { useEffect, useRef } from "react";
import "@brahimelghalawi/litha-coffee-loader";

// React 19 : propriétés et événements directement sur la balise.
export function CoffeeLoader({ messages, onReady }) {
  const ref = useRef(null);
  useEffect(() => ref.current.show(), []);

  return (
    <litha-coffee-loader
      ref={ref}
      auto-close
      lang="fr"
      messages={messages}
      onlitha-ready={onReady}
    />
  );
}
```

Le cas le plus courant n'a besoin d'aucune balise :

```jsx
import { useState } from "react";
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

// Le cas le plus courant, sans balise : wrap() dans un gestionnaire d'événement.
export function Produits() {
  const [produits, setProduits] = useState([]);
  const charger = async () => {
    setProduits(await LithaLoader.wrap(fetch("/api/produits").then((r) => r.json())));
  };
  return (
    <>
      <button onClick={charger}>Charger les produits</button>
      <ul>{produits.map((p) => <li key={p.id}>{p.nom}</li>)}</ul>
    </>
  );
}
```

### Vue 3

Déclarez la balise comme élément personnalisé :

```js
// vite.config.js : la balise est un élément personnalisé, pas un composant Vue.
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [vue({ template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith("litha-") } } })],
});
```

```vue
<script setup>
import { ref } from "vue";
import "@brahimelghalawi/litha-coffee-loader";

const loader = ref(null);
const messages = ["Torréfaction de vos données…"];
const onReady = () => console.log("Bon café !");
</script>

<template>
  <button @click="loader.show()">Afficher</button>
  <litha-coffee-loader ref="loader" auto-close lang="fr" :messages="messages" @litha-ready="onReady" />
</template>
```

### Angular

```ts
import { Component, CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

@Component({
  selector: "app-cafe",
  schemas: [CUSTOM_ELEMENTS_SCHEMA], // autorise <litha-coffee-loader>
  template: `
    <button (click)="loader.show()">Afficher</button>
    <button (click)="charger()">Charger les produits</button>
    <litha-coffee-loader #loader auto-close lang="fr" [messages]="messages" (litha-ready)="onReady()" />
  `,
})
export class CafeComponent {
  messages = ["Torréfaction de vos données…"];
  produits: unknown = null;

  async charger() {
    this.produits = await LithaLoader.wrap(fetch("/api/produits").then((r) => r.json()));
  }
  onReady() {
    console.log("Bon café !");
  }
}
```

### Svelte 5

```svelte
<script>
  import "@brahimelghalawi/litha-coffee-loader";

  let loader;
  const messages = ["Torréfaction de vos données…"];
</script>

<button onclick={() => loader.show()}>Afficher</button>
<litha-coffee-loader bind:this={loader} auto-close lang="fr" {messages}
  onlitha-ready={() => console.log("Bon café !")}></litha-coffee-loader>
```

### Adaptateurs facultatifs

Des points d'entrée séparés (`/react`, `/vue`, `/angular`, moins de 1 Ko gzip chacun) lient
un `LithaLoader` au cycle de vie d'un composant. Le framework est une `peerDependency`
facultative.

```jsx
import { useLithaLoader } from "@brahimelghalawi/litha-coffee-loader/react";

export function Enregistrer() {
  const loader = useLithaLoader({ autoClose: true }); // même loader à chaque rendu, détruit au démontage
  return <button onClick={() => loader.track(enregistrer())}>Enregistrer</button>;
}
```

Vue : `useLithaLoader()` (dans `setup()`) depuis `…/vue` ; Angular : `injectLithaLoader()`
depuis `…/angular`. Détail dans [`docs/api.md`](docs/api.md#adaptateurs-react-vue-et-angular).

## SSR

L'import ne touche ni `window`, ni `document`, ni `customElements` : il fonctionne côté
serveur (Next.js, Nuxt, Angular SSR, SvelteKit…), et la balise n'est enregistrée que dans un
navigateur. Côté serveur, `new LithaLoader()` et ses méthodes sont sans effet, et `wrap()`
renvoie l'opération telle quelle. Avec l'App Router de Next.js, utilisez-le dans un composant
client (`"use client"`).

## Taille et performance

| Mesure | Résultat |
|---|---|
| Module ESM (sans le son) | 13,5 Kio gzip, zéro dépendance d'exécution |
| Build IIFE pour CDN (son inclus) | 14,95 Kio gzip |
| Son (chargé seulement si `sound` est activé) | 1,4 Kio gzip, synthétisé : aucun fichier audio |
| Fluidité | 60 images/s ; seuls `transform` et `opacity` sont animés ; SVG dessiné à la main, aucune image ni police externe |
| Après la fermeture | aucun timer, `requestAnimationFrame`, animation ou listener restant ; animations en pause quand l'onglet est masqué |

Navigateurs récents : Chrome et Edge ≥ 111, Firefox ≥ 113, Safari ≥ 16.2.

## Démo

[https://brahimelghalawi.github.io/Litha-Espresso-Chartres/](https://brahimelghalawi.github.io/Litha-Espresso-Chartres/) : « Le Comptoir du Grain », un café fictif dont chaque page se charge
avec le loader, avec une page de téléchargement à progression réelle et une page de réglages
pour essayer toutes les options.

## Engagements de Litha Espresso

Fournis en français et en anglais par `CSR_MESSAGES`, à passer dans `messages`. Ce sont les
seules affirmations sur l'entreprise :

1. Torréfaction aux granulés de bois.
2. Emballages biosourcés.
3. Rémunération équitable des producteurs.
4. Transport du café par voilier-cargo.

Le logo de Litha Espresso n'est pas reproduit : le nom est écrit en texte simple, dans la
police du système. La machine est un dessin original.

## Licence

[MIT](LICENSE). Réalisé pour la Nuit de l'Info 2026, défi « Litha Coffee Loading ».
Historique : [`CHANGELOG.md`](CHANGELOG.md) · Crédits : [`CREDITS.md`](CREDITS.md).
