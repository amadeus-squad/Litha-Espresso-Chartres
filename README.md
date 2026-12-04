# litha-coffee-loader

Loader web en forme de machine à café Litha Espresso qui remplit un verre de café dans une fenêtre modale pendant vos chargements.

**En une ligne**, autour de n'importe quelle requête :

```js
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

const data = await LithaLoader.wrap(fetch("/api/data").then((r) => r.json()));
```

La fenêtre s'affiche pendant la requête (rien si elle dure moins de 300 ms), passe à
« Bon café ☕ » ou à l'état erreur, puis se ferme. La promesse renvoie le résultat de la
requête, ou son erreur.

> README complet (GIF, tableau des options, exemples React, Vue et Angular) : à venir. Cette
> section décrit déjà comment intégrer le loader.

## Intégrer le loader sur n'importe quel site

Le composant est un Web Component sans dépendance. Ses styles sont isolés dans son Shadow DOM :
il n'ajoute aucun style global et ne dépend pas des styles du site. La fenêtre s'ouvre au
premier plan (`<dialog>` modal), quel que soit le `z-index` des autres éléments.

### 1. Avec npm

```bash
npm install @brahimelghalawi/litha-coffee-loader
```

```js
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

try {
  const data = await LithaLoader.wrap(fetch("/api/data").then((r) => r.json()), { autoClose: true });
} catch (error) {
  // L'état erreur s'est affiché ; l'erreur de la requête est propagée.
}
```

Plusieurs `wrap()` simultanés partagent une seule fenêtre. Pour piloter la progression
vous-même : `new LithaLoader(options)`, puis `show()`, `setProgress(n)`, `finish()` ou
`fail()`.

### 2. Avec une balise `<script>` (CDN)

```html
<script src="https://cdn.jsdelivr.net/npm/@brahimelghalawi/litha-coffee-loader/dist/litha-coffee-loader.iife.js"></script>
<script>
  const { LithaLoader } = LithaCoffeeLoader;
  LithaLoader.wrap(fetch("/api/data"));
</script>
```

La balise `<litha-coffee-loader>` est enregistrée dès le chargement. L'API est disponible sur
l'objet global `LithaCoffeeLoader`. Exemple complet, sans outil de build :
[`examples/plain-html/index.html`](examples/plain-html/index.html).

### 3. Avec la balise HTML

```html
<litha-coffee-loader lang="fr" drink="cappuccino" auto-close></litha-coffee-loader>
```

Puis, sur l'élément : `show()`, `setProgress(n)`, `finish()`, `fail(message?)` et `close()`.
Attributs, options, événements et personnalisation : [`docs/api.md`](docs/api.md).

## Licence

MIT
