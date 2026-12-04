# Exemples

Exemples minimaux d'intégration de `@brahimelghalawi/litha-coffee-loader`. Ils ne font pas
partie du paquet npm (le champ `files` de `package.json` ne les inclut pas) et le paquet
n'ajoute aucun framework à ses dépendances.

| Dossier | Contenu |
|---|---|
| `plain-html/` | Page HTML seule : build IIFE chargé par une balise `<script>`, sans outil de build |
| `react18/` | React 18 : propriétés objet et événements passés par une `ref` |
| `react19/` | React 19 : `wrap()` autour d'une requête, et la balise avec `messages` et `onlitha-ready` |
| `vue/` | Vue 3 : `isCustomElement` dans `vite.config.js`, `:messages` et `@litha-ready` |
| `angular/` | Angular : `CUSTOM_ELEMENTS_SCHEMA`, `[messages]` et `(litha-ready)` ; `npm run check` compile en AOT avec `strictTemplates` |
| `svelte/` | Svelte 5 : `{messages}` et `onlitha-ready` |

Chaque exemple montre les deux usages : `LithaLoader.wrap(promesse)` autour d'une requête
(simulée, 2 s), et la balise `<litha-coffee-loader>` pilotée par le framework.

## Lancer un exemple

Chaque exemple installe le paquet publié sur npm (`^1.0.0`) :

```bash
cd examples/react19      # ou react18, vue, angular, svelte
npm install
npm run dev
```

Pour essayer une modification locale de la bibliothèque, remplacez la version par
`"file:../.."` après `npm run build` à la racine du dépôt.
