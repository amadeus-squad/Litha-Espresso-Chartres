# litha-coffee-loader

Loader web en forme de machine à café Litha Espresso qui remplit un verre de café dans une fenêtre modale pendant vos chargements.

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
import "@brahimelghalawi/litha-coffee-loader";

const loader = document.querySelector("litha-coffee-loader");
loader.show();
try {
  await fetch("/api/data");
  loader.finish();
} catch {
  loader.fail();
}
```

### 2. Avec une balise `<script>` (CDN)

```html
<script src="https://cdn.jsdelivr.net/npm/@brahimelghalawi/litha-coffee-loader/dist/litha-coffee-loader.iife.js"></script>
```

La balise `<litha-coffee-loader>` est enregistrée dès le chargement. L'API est aussi disponible
sur l'objet global `LithaCoffeeLoader`. Exemple complet, sans outil de build :
[`examples/plain-html/index.html`](examples/plain-html/index.html).

### 3. Avec la balise HTML

```html
<litha-coffee-loader lang="fr" drink="cappuccino" auto-close></litha-coffee-loader>
```

Puis, sur l'élément : `show()`, `setProgress(n)`, `finish()`, `fail(message?)` et `close()`.
Attributs, options, événements et personnalisation : [`docs/api.md`](docs/api.md).

## Licence

MIT
