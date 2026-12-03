# Cahier des charges — version finale
## `litha-coffee-loader` · Défi « Litha Coffee Loading » · Nuit de l'Info 2026

> **Référence fonctionnelle du projet.** Le `CLAUDE.md` est la référence technique ; en cas de
> contradiction, ce document l'emporte. Les deux documents utilisent la même numérotation
> (F1–F19) et les mêmes valeurs.
> Les points marqués **[Décision ouverte]** restent à trancher (voir §14). Les éléments
> attendus officiels, publiés au lancement, sont repris en §2.1.

---

## 1. Présentation

| Élément | Détail |
|---|---|
| Événement | Nuit de l'Info 2026 (20ᵉ édition) |
| Défi | Litha Coffee Loading – Faites couler le café, pas les performances ! |
| Partenaire | Litha Espresso Chartres (solutions café en entreprise) |
| Hub | Lycée Fulbert |
| Thème | Ergonomie, expérience utilisateur (UX/UI), animation web |
| Lien avec le sujet | Le composant est utilisé dans l'application de l'équipe pour le sujet national |
| Nom du paquet | `@brahimelghalawi/litha-coffee-loader` (plan B : `litha-coffee-loader` déjà pris sur npm) |
| Balise | `<litha-coffee-loader>` (inchangée dans tous les cas) |
| Licence | MIT |

**Valeurs du partenaire — seuls faits utilisables dans les textes :**
1. torréfaction aux granulés de bois ;
2. emballages biosourcés ;
3. rémunération équitable des producteurs ;
4. transport du café par voilier-cargo.

**Aucune autre affirmation** sur l'entreprise (chiffres, labels, lieux…) ne doit être inventée.

---

## 2. Objectif

Transformer le **temps de chargement** en **pause-café** : une expérience originale, immersive
et conviviale. Une machine à café Litha Espresso, affichée dans une **fenêtre modale**, remplit
progressivement un **verre** (pas une tasse) pendant le chargement. À la fin, l'état
« Bon café ☕ » s'affiche, puis la fenêtre se ferme automatiquement ou via un bouton.
Le composant est **réutilisable, personnalisable et publié sur npm** (et disponible via CDN).

### 2.1 Éléments attendus officiels

> Résumé des éléments attendus publiés pour le défi, avec l'exigence ou la section qui y
> répond. En cas de doute, le texte officiel du défi fait foi.

**Obligatoires :**

| Élément attendu | Réponse |
|---|---|
| Loader animé : une machine à café remplit un verre dans une fenêtre modale | F1, F2, F7, F8 |
| Aux couleurs de Litha Espresso | §10 (machine verte `#005C35`, texte blanc) |
| Interface responsive (mobile portrait et paysage, desktop) | **F19**, §9.6 |
| Composant réutilisable et personnalisable, publié sur npm | F3–F6, F9, §6, §11 |
| Compatible avec les frameworks (React, Vue, Angular) | §9.4, exemples dans le README et la démo (§11) |
| Démo accessible en ligne | §11 (GitHub Pages si le dépôt est public, sinon Netlify) |
| Messages pendant l'attente | F12 (messages RSE) |

**Pour aller plus loin :**

| Élément attendu | Réponse |
|---|---|
| Plusieurs boissons | **F16** : espresso, café long, cappuccino |
| Son | **F18** : Web Audio, désactivé par défaut |
| Effets visuels : vapeur, mousse, grains de café | F2, §8 (scène) |
| Messages humoristiques | F12 (catégorie « humoristiques ») |
| Easter egg | F17 **[Décision ouverte]** |

---

## 3. Périmètre

**Inclus :**
- Web Component `<litha-coffee-loader>` et classe `LithaLoader` au-dessus de lui.
- Animation d'une machine qui remplit un verre (modes déterminé, indéterminé et auto).
- États « café prêt » et « erreur », fermeture automatique ou par bouton, en fondu.
- Personnalisation (attributs, options, `theme`, variables CSS, `::part()`, messages).
- Accessibilité complète (clavier, lecteur d'écran, animations réduites, mode sombre).
- Publication npm + CDN, documentation, page de démonstration.
- Intégration dans l'application principale de l'équipe.

**Exclus :**
- Connexion aux services réels de Litha (commande, paiement…).
- Navigateurs obsolètes (Internet Explorer).
- Reproduction du **logo** de l'entreprise ou de sa charte graphique officielle. Seule la
  couleur verte est reprise, de façon approximative (voir §10).

---

## 4. Utilisateurs cibles

1. **Le développeur intégrateur** : installation en une ligne, API simple, documentation claire,
   aucun conflit de styles, compatible avec son framework.
2. **L'utilisateur final** : comprendre que quelque chose se passe, patienter agréablement,
   reprendre vite, comprendre un échec.
3. **L'utilisateur ayant des besoins spécifiques** : lecteur d'écran, navigation au clavier,
   sensibilité aux animations, préférence de thème sombre.

---

## 5. Exigences fonctionnelles

### 5.1 Essentielles

| Code | Exigence |
|---|---|
| F1 | **Modale** : `<dialog>` natif ouvert avec `showModal()`, bloquant l'interaction avec la page |
| F2 | **Machine et verre** : machine à café animée, aux couleurs de Litha Espresso, remplissant progressivement un **verre** ; effets visuels : vapeur, mousse (crème) et grains de café |
| F3 | **Mode déterminé** : `setProgress(n)` (0–100) pilote le niveau ; atteindre 100 appelle `finish()` |
| F4 | **Mode indéterminé** : remplissage asymptotique `90 × (1 − e^(−t/τ))`, τ = 3000 ms, plafonné à **90 %**, complété à `finish()` |
| F5 | **Mode auto** (défaut) : indéterminé jusqu'au premier `setProgress()`, puis déterminé, sans recul au passage |
| F6 | **Progression bornée et monotone** : hors bornes → ramenée dans 0–100 ; non numérique → ignorée ; valeur inférieure → ignorée ; chaque `show()` repart de 0 |
| F7 | **État « café prêt »** : verre plein, « Bon café ☕ », célébration discrète, pendant `ready-duration` |
| F8 | **Fermeture** : automatique (`auto-close`) ou par un bouton « Fermer » qui reçoit le focus ; fondu d'opacité |
| F9 | **`LithaLoader.wrap(promise, options?)`** : affichage autour d'une opération ; résolue → `finish()`, rejetée → `fail()` ; la promesse retournée se règle dès la fin de l'opération (`waitForClose: true` pour attendre la fermeture) ; plusieurs `wrap()` simultanés partagent une seule fenêtre |
| F10 | **Anti-flash** : `show-delay` (rien ne s'affiche si l'opération finit avant) et `min-duration` (durée minimale une fois affiché) |
| F11 | **État « erreur »** : `fail(message?)` affiche un message bienveillant pendant `ready-duration`, puis fermeture ; événement `litha-error` |
| F19 | **Interface responsive** : mobile portrait et paysage, desktop ; SVG avec `viewBox` et taille relative ; `<dialog>` adaptée aux petits écrans (voir §9.6) |

F19 est une exigence essentielle ajoutée après la publication des éléments attendus. Elle
garde le numéro 19 pour ne pas décaler la numérotation existante.

### 5.2 Importantes

| Code | Exigence |
|---|---|
| F12 | **Messages rotatifs** (toutes les 3 s), en deux catégories : **RSE** (fondés uniquement sur les 4 faits du §1) et **humoristiques** (autorisés s'ils n'affirment rien sur l'entreprise) ; 4 + 4 messages par défaut (fr/en) ; `messages` ajoute des messages (ex. sujet national) ; `defaultMessages: false` retire les messages par défaut |
| F13 | **Événements et callbacks** : événements DOM `litha-show`, `litha-progress`, `litha-ready`, `litha-error`, `litha-cancel`, `litha-close` ; callbacks `onShow`, `onReady`, `onError`, `onCancel`, `onClose` (en plus des événements ; `onError(error)` reçoit `detail.error`, `onClose(reason)` reçoit `detail.reason`) |
| F14 | **Annulation** : avec `dismissible`, Échap pendant le chargement émet `litha-cancel` puis ferme la fenêtre (l'opération surveillée n'est pas interrompue) |
| F15 | **Langues** : `fr` (défaut) et `en` ; `ar` avec `dir="rtl"` **[Décision ouverte]** |

### 5.3 Bonus

| Code | Exigence |
|---|---|
| F16 | **Types de boissons** via `drink` : `"espresso"` (défaut), `"long"` (café long), `"cappuccino"` |
| F17 | **Easter egg** (ex. clic sur la machine, « double shot » si l'attente est longue) **[Décision ouverte]** |
| F18 | **Son** synthétisé par la Web Audio API (aucun fichier), **désactivé par défaut** ; activé par l'attribut `sound` |

### 5.4 Cas limites

- `finish()` ou `fail()` avant la fin de `show-delay` : rien ne s'affiche ; `litha-ready`
  (ou `litha-error`) puis `litha-close` (`reason: "early"`) sont émis, mais pas `litha-show`.
- `close()` avant la fin de `show-delay` : rien ne s'affiche ; `litha-close`
  (`reason: "api"`) est émis, jamais `litha-show`.
- `show()` pendant le chargement (`pending` ou `brewing`) : sans effet.
- `show()` pendant l'état final (prêt ou erreur) ou la fermeture : le chargement en cours se
  termine par `litha-close` (`reason: "replaced"`), puis un nouveau chargement démarre
  aussitôt à 0, **sans** `show-delay`, et émet `litha-show`.
- `close()` pendant le chargement : fondu immédiat, sans état prêt.
- Plusieurs `wrap()` : la fenêtre passe à l'état final quand la **dernière** opération se
  termine ; si au moins une a échoué, l'état final est « erreur » et montre le **premier**
  échec. Les options du premier `wrap()` d'un chargement s'appliquent ; celles des appels
  suivants sont ignorées, sauf `waitForClose`, propre à chaque appel. Chaque promesse se
  règle avec son propre résultat ou sa propre erreur.
- `wrap()` pendant l'état final ou la fermeture : même remplacement que `show()`
  (`litha-close` avec `reason: "replaced"`, puis nouveau chargement sans `show-delay`).
- Retrait de l'élément du DOM à tout moment : nettoyage complet des timers et listeners,
  **aucun événement émis**. Les promesses de `wrap()` avec `waitForClose: true` cessent
  d'attendre la fermeture : elles se règlent dès que leur opération est terminée.
- Chaque chargement affiché émet exactement un `litha-show` et un `litha-close`.

---

## 6. API publique

### 6.1 Web Component — attributs

| Attribut | Valeurs | Défaut |
|---|---|---|
| `progress` | 0–100, borné, ne recule jamais dans un même chargement | `0` |
| `mode` | `"auto"` \| `"determinate"` \| `"indeterminate"` | `"auto"` |
| `open` | booléen ; reflète la visibilité (présent de l'affichage à la fermeture) ; l'ajouter appelle `show()`, le retirer appelle `close()` | absent |
| `show-delay` | ms | `300` |
| `min-duration` | ms | `1000` |
| `ready-duration` | ms (durée de l'état final, prêt ou erreur) | `1200` |
| `auto-close` | booléen | absent |
| `dismissible` | booléen (Échap autorisé pendant le chargement) | absent |
| `lang` | `"fr"` \| `"en"` | `"fr"` |
| `drink` | `"espresso"` \| `"long"` \| `"cappuccino"` (F16) | `"espresso"` |
| `sound` | booléen (F18) | absent |

### 6.2 Méthodes
Élément et `LithaLoader` : `show()`, `setProgress(n)`, `finish()`, `fail(message?)`, `close()`.
Statique : `LithaLoader.wrap(promise, options?)`.

### 6.3 Événements DOM
`CustomEvent` avec `bubbles: true` et `composed: true`.

| Événement | Moment | `detail` |
|---|---|---|
| `litha-show` | la fenêtre devient visible | — |
| `litha-progress` | la progression change : à chaque valeur acceptée en mode déterminé ; en mode indéterminé ou auto, quand le pourcentage entier affiché change (au plus une fois par image) | `{ progress }` |
| `litha-ready` | le café est prêt (100 %) | — |
| `litha-error` | `fail()` ou promesse rejetée | `{ error }` |
| `litha-cancel` | Échap pendant le chargement (si `dismissible`) | — |
| `litha-close` | la fenêtre est fermée (ou le chargement s'est terminé sans affichage) | `{ reason }` |

- `reason` : `"auto"` (fermeture automatique), `"user"` (bouton « Fermer » ou Échap à l'état
  final), `"cancel"` (Échap pendant le chargement avec `dismissible`), `"api"` (appel de
  `close()`), `"replaced"` (un nouveau chargement a remplacé celui-ci), `"early"` (`finish()`
  ou `fail()` avant `show-delay`, rien n'a été affiché).
- `error` : la raison du rejet pour `wrap()` ; pour `fail(message?)`, le message passé (ou
  `undefined`).

### 6.4 Options de `LithaLoader`
Tous les attributs en camelCase (`showDelay`, `minDuration`, `readyDuration`, `autoClose`,
`dismissible`, `lang`, `mode`, `drink`, `sound`) + `theme` (objet converti en variables `--litha-*`),
`messages`, `defaultMessages`, `waitForClose` (pour `wrap`) et les callbacks.

### 6.5 Exemples

```html
<litha-coffee-loader auto-close></litha-coffee-loader>
```

```js
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

// Usage le plus simple
const data = await LithaLoader.wrap(fetch("/api/data").then(r => r.json()));

// Usage manuel avec options
const loader = new LithaLoader({
  autoClose: true,
  lang: "fr",
  messages: ["Préparation de vos données…"],
  theme: { primary: "#005C35" },
  onReady: () => console.log("Bon café !")
});
loader.show();
loader.setProgress(60);
loader.finish();
```

Via CDN :
```html
<script src="https://cdn.jsdelivr.net/npm/@brahimelghalawi/litha-coffee-loader"></script>
<!-- global : LithaCoffeeLoader -->
```

---

## 7. Comportement temporel

| Règle | Valeur | Effet |
|---|---|---|
| `show-delay` | 300 ms | Rien ne s'affiche si l'opération se termine avant |
| `min-duration` | 1000 ms | Une fois affiché, le loader reste visible au moins ce temps |
| `ready-duration` | 1200 ms | Durée de l'état final (prêt ou erreur) avant fermeture automatique |
| Plafond indéterminé | 90 % | Jamais dépassé sans `finish()` |
| τ (courbe indéterminée) | 3000 ms | ≈ 57 % à 3 s, ≈ 78 % à 6 s, ≈ 86 % à 9 s |
| Rotation des messages | 3000 ms | Changement du message affiché |

**Fermeture automatique** à `max(visible + min-duration, final + ready-duration)`.

**Machine d'états** :

```
idle → pending → brewing → ready | error → closing → closed
pending → closed     fin avant show-delay (finish(), fail() ou close()) : rien ne s'affiche
brewing → closing    close(), ou Échap avec dismissible
ready | error | closing → brewing   show() ou wrap() : remplacement ("replaced"), sans show-delay
```

---

## 8. Scène

1. **Démarrage** : la machine s'allume, quelques grains de café tombent dans la trémie, une
   légère vapeur s'échappe.
2. **Coulée** : le filet de café coule et le verre se remplit selon la progression ; la
   mousse (crème, ou mousse de lait pour le cappuccino) monte avec le café.
3. **Attente prolongée** : messages changeants et détails vivants (gouttes, vapeur, grains).
4. **Café prêt** : verre plein, « Bon café ☕ », célébration discrète.
5. **Erreur** : « Oups, le café a débordé… Le chargement a échoué. »
   (en : « Oops, the coffee spilled… Loading failed. »), sans effet alarmant.
6. **Fermeture** : fondu d'opacité.

---

## 9. Exigences non fonctionnelles

### 9.1 Architecture
- **TypeScript** compilé en JS vanilla ; **zéro dépendance d'exécution**.
- **Shadow DOM** (`mode: "open"`) : styles isolés.
- **Compatible SSR** : aucun accès à `window`, `document`, `customElements` à l'import ;
  enregistrement protégé.
- Logique (`core/`) pure, fonction du temps injecté ; seule la vue crée des timers.
- Le Web Component ne se retire jamais lui-même du DOM ; `LithaLoader` retire l'élément qu'il a créé.
- **Sorties** : ESM + IIFE (global `LithaCoffeeLoader`) + `.d.ts`.

### 9.2 Performance (cible 60 fps)
- SVG léger dessiné à la main, inline ; aucune image ni police externe.
- Animer uniquement `transform` et `opacity`.
- Café = rectangle animé en `translateY` dans un `clipPath` statique en forme de verre
  (pas de `scaleY`) ; `transform-box: fill-box` sur tout élément SVG transformé.
- Interdit : animer `height`, `top`, `margin`, `filter`.
- Nettoyage de tous les timers, `requestAnimationFrame` et listeners après fermeture.
- **Budget gzip** : 10 Ko visé, **15 Ko maximum** par bundle.

### 9.3 Accessibilité
- `<dialog>` natif + `showModal()`, `aria-labelledby` vers le titre ; focus et inertie gérés
  par le navigateur (pas de focus-trap manuel).
- **Échap** : bloqué pendant le chargement (sauf `dismissible`) ; autorisé à l'état final.
- **Bouton « Fermer »** à l'état final si `auto-close` est désactivé ; il reçoit le focus.
- `role="progressbar"`, `aria-valuemin`/`aria-valuemax` ; `aria-valuenow` et `aria-valuetext`
  (ex. « Remplissage : 60 % ») uniquement en mode déterminé.
- `aria-live="polite"` : paliers 25 / 50 / 75 % (mode déterminé), état prêt, état erreur ;
  jamais à chaque 1 % ; messages rotatifs non annoncés.
- `prefers-reduced-motion: reduce` : pas de boucle, pas de vapeur animée, transitions courtes.
- `prefers-color-scheme: dark` : tokens `--litha-*` redéfinis.
- Contraste WCAG AA (texte ≥ 4.5:1, graphiques ≥ 3:1) dans les deux thèmes.
- Attribut `lang` appliqué au contenu.

### 9.4 Compatibilité
- Chrome, Firefox, Safari, Edge (versions récentes).
- JavaScript natif, React, Vue, Svelte, Angular. Avant React 19 : propriétés objet et
  événements via une `ref`.
- **Exemples React, Vue et Angular** dans le README et dans la démo (extraits de code),
  sans ajouter de dépendance au paquet.
- npm et CDN (IIFE ou ESM).

### 9.5 Qualité
- Tests Vitest : happy-dom pour `view/`, `loader/`, `a11y/` ; node pour `core/`, SSR et
  architecture ; jsdom exclu. Comportement natif du `<dialog>` vérifié à la main dans Chrome,
  Firefox et Safari.
- Documentation : `docs/architecture.md`, `docs/api.md`, `docs/design.md`, README avec GIF.
- Toute modification de l'API ou de la palette met à jour la documentation dans le même commit.
- Versions numérotées (semver).

### 9.6 Responsive (F19)
- Cibles : mobile **portrait** (dès 320 px de large), mobile **paysage** (faible hauteur,
  ex. 640 × 360) et **desktop**.
- SVG avec `viewBox`, sans largeur ni hauteur fixes en pixels : sa taille est relative au
  conteneur (`width: 100%`, hauteur limitée en `vh`/`dvh`).
- `<dialog>` adaptée aux petits écrans : largeur `min(92vw, 420px)`, hauteur maximale
  `100dvh` moins une marge, aucun défilement horizontal.
- En paysage de faible hauteur, la machine et le texte se placent côte à côte.
- Bouton « Fermer » d'au moins 44 × 44 px (cible tactile).
- Ces changements de mise en page passent par des media queries, jamais par une animation
  de dimensions (§9.2).

---

## 10. Identité visuelle

- **Aux couleurs de Litha Espresso** (obligatoire) : la machine est **verte `#005C35`** avec
  un **texte blanc**. Ce vert a été relevé sur le logo de l'entreprise et reste
  **approximatif** : ce n'est pas une valeur officielle.
- Le **logo** de l'entreprise n'est **pas reproduit** : seul le nom « Litha Espresso » est
  écrit, en texte simple, sur la machine.
- Le reste de la palette (bruns, crème) sert le café et le fond. Toutes les couleurs passent
  uniquement par les variables `--litha-*` et restent des **valeurs par défaut à ajuster**.
- Machine **originale**, inspirée des machines professionnelles, sans copier un modèle existant.
- `::part()` exposés : `dialog`, `machine`, `glass`, `coffee`, `message`, `close-button`.

---

## 11. Livrables

- [ ] Paquet publié sur **npm**.
- [ ] **Dépôt GitHub public** avec le code source.
- [ ] **Démo accessible en ligne** (obligatoire) permettant de tester toutes les options :
      **GitHub Pages** si le dépôt est public, sinon **Netlify**.
- [ ] **README** complet avec **GIF** : installation, exemples, tableau des options,
      exemples **React, Vue et Angular**.
- [ ] **Intégration** dans l'application du sujet national, **installée via npm**.

---

## 12. Intégration dans le projet principal

- `npm install @brahimelghalawi/litha-coffee-loader` (pas de copie de fichiers).
- Usage principal : `LithaLoader.wrap()` autour des récupérations de données ; envoi de
  formulaires si présents ; navigation entre pages uniquement si l'application est une SPA
  **[Décision ouverte selon le sujet]**.
- Messages liés au sujet national via `messages`.

---

## 13. Étapes de travail

| Étape | Contenu |
|---|---|
| 0. Préparation | Compte npm, email vérifié, 2FA, test de `npm login`, vérification du nom, dépôt initialisé |
| 1. Compréhension | Lecture du sujet et des éléments attendus, arbitrage des décisions ouvertes |
| 2. Design | SVG de la machine et du verre (`clipPath`), parties animables |
| 3. Cœur | `core/` : bornage, non-recul, courbe, mode auto, machine d'états (testés) |
| 4. Vue | Web Component, `<dialog>`, rendu, événements, états prêt / erreur |
| 5. Loader | Classe `LithaLoader`, `wrap`, fenêtre partagée, callbacks |
| 6. Accessibilité | ARIA, live-region, Échap, bouton Fermer, animations réduites, mode sombre |
| 7. Personnalisation | `--litha-*`, `theme`, `::part()`, messages, langues |
| 8. Créativité | Détails vivants, bonus (F16–F18) |
| 9. Publication | Build, taille, tests, README, `npm publish` (sur accord explicite) |
| 10. Intégration | Utilisation dans l'application principale |
| 11. Rendu | Liens, démonstration, vérification finale |

**Méthode** : plan validé avant implémentation, une étape à la fois, test par l'utilisateur
entre chaque étape.

---

## 14. Décisions ouvertes

- **Easter egg** (F17) : nature et déclencheur.
- **Langue arabe** (F15, avec RTL).
- **Intégration au sujet national** : moments de chargement utilisés dans l'application
  et messages liés au sujet (§12).

Décisions tranchées : boissons (F16 : espresso, café long, cappuccino), son (F18 : Web Audio,
désactivé par défaut), couleurs (§10), responsive (F19), éléments attendus (§2.1).

---

## 15. Risques et solutions

| Risque | Solution |
|---|---|
| Nom du paquet déjà pris | Plan B : `@<mon-username>/litha-coffee-loader` |
| Email non vérifié ou 2FA bloquant pendant la nuit | Préparer le compte et tester `npm login` avant |
| Manque de temps | Livrer F1–F11 et F19, puis F12–F15, puis les bonus |
| Animation lourde | `transform`/`opacity` uniquement, contrôle 60 fps |
| Dépassement du budget de taille | `npm run size` à chaque étape, SVG minimaliste |
| Tests du `<dialog>` peu fiables en happy-dom | Vérification manuelle dans les trois navigateurs |
| Affirmations inexactes sur l'entreprise | Textes limités aux 4 faits fournis |
| Ambiguïté dans les attentes | Lire les éléments attendus au lancement, questions sur Discord |

---

## 16. Règles

- **Ne jamais lancer `npm publish`** sans accord explicite.
- **Ne jamais** ajouter Claude comme co-auteur (`Co-Authored-By`), ni aucune mention de Claude
  ou d'Anthropic, dans les commits ou les descriptions de PR.

---

## 17. Critères d'acceptation

- [ ] Rien ne s'affiche pour une opération de moins de 300 ms.
- [ ] Une fois affiché, le loader reste visible au moins 1000 ms.
- [ ] Le verre se remplit selon la progression et ne recule jamais dans un même chargement.
- [ ] En mode indéterminé, le verre ne dépasse pas 90 % avant `finish()`.
- [ ] En mode auto, le passage à déterminé ne fait pas reculer le niveau.
- [ ] L'état « Bon café ☕ » dure 1200 ms puis la fenêtre se ferme en fondu (ou un bouton
      « Fermer » apparaît et reçoit le focus).
- [ ] Une promesse rejetée dans `wrap()` affiche l'état erreur et l'erreur est propagée.
- [ ] Plusieurs `wrap()` simultanés partagent une seule fenêtre.
- [ ] Échap bloqué pendant le chargement (sauf `dismissible`), autorisé à l'état final.
- [ ] Annonces correctes avec un lecteur d'écran (paliers, prêt, erreur).
- [ ] Version simplifiée avec `prefers-reduced-motion` ; mode sombre avec `prefers-color-scheme`.
- [ ] Contrastes AA vérifiés dans les deux thèmes.
- [ ] **Responsive** : à 320 px de large (portrait), en paysage mobile (640 × 360) et sur
      desktop, la machine, le verre, le texte et le bouton sont entièrement visibles, sans
      défilement horizontal ni débordement de la fenêtre.
- [ ] La machine est verte (`#005C35`) avec le nom « Litha Espresso » en blanc, sans logo.
- [ ] Les trois boissons (`espresso`, `long`, `cappuccino`) s'affichent correctement.
- [ ] Aucun son sans l'attribut `sound`.
- [ ] La démo est accessible en ligne.
- [ ] Import sans erreur en SSR ; aucun timer ni listener restant après fermeture.
- [ ] Bundle ≤ 15 Ko gzip (objectif 10 Ko) ; `dependencies` vide.
- [ ] `npm install` puis utilisation dans un projet neuf réussit du premier coup (npm et CDN).
- [ ] Intégré et fonctionnel dans l'application principale.
