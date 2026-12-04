# Design — litha-coffee-loader

> Référence fonctionnelle : `docs/cahier-des-charges.md` (§8 scène, §9.3 accessibilité,
> §9.6 responsive, §10 identité visuelle). Toutes les couleurs passent **uniquement** par
> les variables `--litha-*` et restent des **valeurs par défaut à ajuster**.
>
> Référence visuelle : `references/litha-loader-reference.gif`, ses images clés
> `references/frame-01-start-empty.png`, `frame-02-pouring-lcd-message.png`,
> `frame-03-almost-full.png`, `frame-04-ready-steam.png`, et le script qui les produit,
> `references/litha-loader-reference.py`. Ce script est la source de vérité pour les formes, les
> positions, les couleurs et le minutage ; sa fonction `message_cloud` (nuage de message) n'est
> pas utilisée : le design final n'a pas de nuage.

## Identité visuelle

- **Aux couleurs de Litha Espresso** : machine **verte `#275A39`**, texte et traits **blancs
  `#FFFFFF`**, contours brun foncé `#3A2A22`, liseré doré `#E1BD8F`. Ce vert a été relevé sur
  une image du logo et reste **approximatif** : ce n'est **pas** une valeur officielle. Aucune
  teinte menthe ou turquoise ; seules de petites touches claires dérivées de ce vert
  (`#88A492` pour les liserés, `#D4DED7` pour l'écran LCD et le voyant, `#A9BDB0` pour les
  textes verts en thème sombre). Toutes passent par des variables `--litha-*`.
- **Pas de carte** : la fenêtre est transparente, la machine et ses textes flottent au-dessus
  de la page. Un halo doux de la couleur `--litha-bg` (trois `text-shadow`) garde les textes
  lisibles sur n'importe quel fond. Le fond derrière la fenêtre se choisit avec `backdrop` :
  `none` (défaut), `dim` (voile) ou `blur` (voile clair et flou).
- Le logo n'est **pas** reproduit : seul le nom « Litha Espresso » est écrit, en texte
  simple, sur la machine et sur le verre.
- La machine est **originale** (machine à colonne latérale) : elle s'inspire des machines
  professionnelles sans copier un modèle existant.

## Dessin (SVG, `viewBox="76 8 328 426"`)

Coordonnées du script (espace 480 × 510 ; `S = 3` n'est que l'échelle de rendu du GIF). Le
cadrage garde la vapeur, le couvercle de la trémie et l'ombre ; les textes du bas sont en HTML.
Le SVG n'a aucune taille fixe en pixels.

| Partie | Description |
|---|---|
| Ombre | Ellipse en dégradé radial sous le plateau (pas de flou). |
| Trémie à grains | Bocal transparent (88 × 88) posé sur la tête, sa partie basse cachée dans la tête ; couvercle et bouton brun foncé ; reflet blanc. **Uniquement des grains** (environ 95, position et angle fixés par un générateur à graine), sans liquide ni fond brun. |
| Tête | Rectangle arrondi (rayon 22) **sauf le coin inférieur gauche, carré** ; liseré clair en haut ; « Litha Espresso » en blanc, gras ; ligne dorée près du bas ; écran LCD sombre ; trois boutons ronds ; voyant. |
| Jambe gauche | Dessinée **derrière** la tête : leurs bords gauches forment une seule ligne continue, sans espace (une pièce verte masque la jonction). |
| Réservoir d'eau | Fenêtre transparente courte dans la jambe, graduations, petite goutte bleue au-dessus, reflet. Eau en deux vagues bleues. |
| Groupe | Tête de groupe acier, porte-filtre et son manche, **un seul bec**. |
| Plateau | Plateau vert plat (même vert que la machine) avec un liseré clair. Pas de soucoupe, de grille ni de buse vapeur. |
| Verre | **Transparent** (blanc à 27 % d'opacité), côtés droits, fond arrondi (rayon 36), bord elliptique en 3D avec reflet, **anse** de 36 × 36 placée haut près du bord, trois bandes de lumière verticales. |
| Boisson | Couches à surface ondulée (crème claire sur café foncé), ombrage cylindrique (bords plus sombres, droite un peu plus), petites bulles qui montent, éclaboussures où le filet touche la surface. `clipPath` statique en forme d'intérieur du verre. |
| Étiquette du verre | « Litha » enroulé autour du cylindre (rayon 64), en 20 unités : la machine porte déjà le nom complet, et un mot court reste lisible à petite taille. Largeurs des glyphes fixées (police système grasse), sans mesure à l'exécution. Chaque lettre suit une légère courbe en sourire, se comprime (`scaleX ≈ cos φ`), s'assombrit et s'estompe vers les bords ; contour crème et ombre foncée décalée pour un effet gravé, dans le vert de la machine. Transformations **calculées une fois** (à la création du gabarit), jamais par image. |
| Vapeur (état prêt) | Cinq volutes sinueuses, deux phases chacune ; trois traits superposés en dégradé (transparent → blanc → transparent), larges de 24, 14 et 6 unités, pour des bords doux, **sans filtre de flou**. |
| Flaque (état erreur) | Petite ellipse de café sur le plateau, à droite du verre. |

## Animations

Seuls `transform` et `opacity` sont animés. Chaque élément SVG transformé a
`transform-box: fill-box` et une origine explicite ; aucune animation ne porte sur un élément
qui a un attribut `transform` (fill-box décalerait le centre de cet attribut).

| Élément | Propriété | Comportement |
|---|---|---|
| Machine (tête et trémie) | `translateX` ±0,45 px | Vibration très légère pendant la coulée (cycle de 140 ms). |
| Tas de grains | `translateY` 0 → 78 | Suit le niveau : le tas s'enfonce dans la machine, vide quand le verre est plein. |
| Grains du bord / du centre | `translate`, `rotate` ±4° | Pendant la coulée : les grains frémissent ; ceux du centre se creusent (4 px) et tourbillonnent (1,25 s). |
| Eau | `translateY` 0 → 64,4 | Suit le niveau ; s'arrête à 30 % de la hauteur, ne se vide jamais. Vagues en `translateX` (0,8 et 0,67 s), bulles claires qui montent (1,5 à 2,8 s). |
| Voyant | `opacity`, `scale` | S'allume en clignotant deux fois (250 ms), puis halo qui pulse (0,9 s). La coulée (filet, vibration, grains, eau) commence **300 ms** après l'allumage, comme dans la référence. |
| Bouton du milieu | `translateY(1px)` | Enfoncé pendant la coulée. |
| Filet | `translateY` | Pousse depuis le bec (350 ms, accélération, après 300 ms de démarrage), largeur constante ; à la fin, se détache du bec et sa queue tombe dans le verre (300 ms). Aucune oscillation. |
| Boisson | `translateY` 75 → 0 | Suit le niveau ; apparaît (`opacity`) quand le filet atteint le fond. Mode déterminé : transition de 300 ms (100 ms avec mouvements réduits) ; mode indéterminé : `requestAnimationFrame`. |
| Vagues de la boisson | `translateX` d'une longueur d'onde | Crème λ 64 en 1,12 s, café λ 52 en sens inverse en 0,86 s ; à l'état prêt, fondu enchaîné (1 s) vers une surface calme. |
| Bulles, éclaboussures | `translate`, `opacity` | Bulles 3 à 5 s ; quatre gouttelettes en arc, 300 ms, décalées. |
| Écran LCD | `translateX`, `opacity` | Message défilant (Web Animations API, 80 px/s) ; « READY » clignote (400 ms). |
| « Chargement » | `translateY(-0.15em)` | Trois points en vague (0,98 s, décalés de 125 ms). |
| Verre (état prêt) | `translateY` | Petit rebond (400 ms). |
| Reflet (état prêt) | `translateX` | Bande claire qui traverse le verre (500 ms). |
| Vapeur (état prêt) | `translate`, `scale`, `opacity` | Monte de 80 unités en s'élargissant (× 1,9) et en s'estompant (2,4 s, en boucle) ; apparition en 500 ms. |
| « Bon café ☕ » | `scale` 0,52 → 1, `opacity` | Grandit et devient net avec la vapeur (550 ms). |
| « Prêt à être dégusté » | `opacity` | Apparaît après (de 450 à 700 ms). |
| Flaque (erreur) | `scaleX`, `opacity` | S'étale (600 ms). |
| Fenêtre | `opacity` | Fondu d'ouverture et de fermeture (250 ms). |

### `prefers-reduced-motion: reduce`

Aucune boucle (ni vibration, ni vagues, ni bulles, ni éclaboussures, ni vapeur, ni points),
aucun défilement sur l'écran LCD : il alterne le pourcentage et un **message court statique**
toutes les 3 s. Le filet apparaît sans pousser, les textes de l'état prêt s'affichent sans
grossissement, la montée finale du café dure 100 ms et le fondu de fermeture 0 ms.

## Écran LCD et textes sous la machine

- **Pendant la coulée** : l'écran affiche le pourcentage entier, aligné à droite sur trois caractères en police monospace comme un afficheur (« ␣␣0% » … « 100% »), pendant 1 s, puis le message
  **défile une fois** de droite à gauche dans l'écran (80 px/s, environ 3,7 s pour le message
  français), puis le pourcentage revient jusqu'à l'état prêt.
- **Message** : un seul. Par défaut, le message humoristique ci-dessous ; le **premier**
  message de l'option `messages` le **remplace**. `defaultMessages: false` sans message
  personnalisé : l'écran n'affiche que le pourcentage.
- **État prêt** : « READY » clignote. **État erreur** : « ERROR » en ambre.
- Sous la machine : « Chargement » (« Loading » en anglais) suivi de trois points qui
  rebondissent en vague. En mode déterminé, et toujours avec les mouvements réduits, le
  pourcentage s'affiche aussi en texte (« Chargement 42 % »). Avec `rotate-messages`, un
  court message humoristique remplace « Chargement » toutes les 2 s (désactivé par défaut).
- Tailles des textes en `rem` (base 1rem ; « Chargement » `clamp(0.95rem, 0.9rem + 0.2vw, 1rem)`,
  « Bon café » 1,1rem, sous-titre 0,9rem), pour suivre le réglage de taille de police de
  l'utilisateur.
- Le message complet est exposé une seule fois aux technologies d'assistance par
  `aria-describedby` sur le `<dialog>` ; il n'est jamais annoncé à répétition.

## Palette et tokens `--litha-*`

L'hôte porte les valeurs claires et `color-scheme: light dark` ; si `light-dark()` est pris en
charge, un bloc `@supports (color: light-dark(#000, #fff))` redéfinit en
`light-dark(clair, sombre)` les seuls tokens qui changent en sombre. Le thème suit la préférence
du système, et `color-scheme: light` ou `dark` sur l'élément le force. Sans prise en charge de
`light-dark()`, seules les valeurs claires s'appliquent.

| Token | Clair | Sombre | Rôle |
|---|---|---|---|
| `--litha-primary` | `#275A39` | `#275A39` | Machine, plateau, bouton « Fermer », étiquette du verre |
| `--litha-primary-deep` | `#275A39` | `#275A39` | Lettres de l'étiquette vers les bords du verre (pas de teinte plus foncée par défaut) |
| `--litha-primary-hi` | `#88A492` | `#88A492` | Liserés clairs de la tête et du plateau |
| `--litha-on-primary` | `#FFFFFF` | `#FFFFFF` | « Litha Espresso » sur la machine, texte du bouton |
| `--litha-ink` | `#3A2A22` | `#D8C7B3` | Contours, couvercle, porte-filtre, anse |
| `--litha-bg` | `#F7F0DC` | `#221A15` | Halo derrière les textes (la fenêtre est transparente) |
| `--litha-text` | `#3A2A22` | `#F3E9DD` | « Chargement » et ses points |
| `--litha-muted` | `#6B4E3A` | `#D2BFAC` | « Prêt à être dégusté » |
| `--litha-gold` | `#E1BD8F` | `#E1BD8F` | Liseré doré de la tête |
| `--litha-steel` | `#968C86` | `#968C86` | Tête de groupe |
| `--litha-glass` | `rgb(255 255 255/.27)` | `rgb(255 255 255/.1)` | Verre transparent |
| `--litha-lcd` | `#161B18` | `#161B18` | Fond de l'écran LCD |
| `--litha-lcd-text` | `#D4DED7` | `#D4DED7` | Texte de l'écran LCD |
| `--litha-lcd-error` | `#F2B35A` | `#F2B35A` | « ERROR » sur l'écran LCD |
| `--litha-power-light` | `#D4DED7` | `#D4DED7` | Voyant allumé et son halo |
| `--litha-coffee` | `#5B3A26` | `#5B3A26` | Café (espresso, cappuccino), filet, flaque |
| `--litha-coffee-long` | `#7A4E33` | `#7A4E33` | Café long |
| `--litha-crema` | `#A87452` | `#C99067` | Crème |
| `--litha-milk-foam` | `#F3E6D3` | `#F3E6D3` | Mousse de lait (cappuccino) |
| `--litha-cocoa` | `#6B3F22` | `#8A5A38` | Cacao sur la mousse (cappuccino) |
| `--litha-success` | `#275A39` | `#A9BDB0` | « Bon café ☕ » |
| `--litha-error` | `#8F5A1C` | `#E0A050` | Message d'erreur (ambre) |
| `--litha-focus` | `#275A39` | `#A9BDB0` | Anneau de focus |
| `--litha-backdrop` | `rgb(58 42 34/.45)` | `rgb(0 0 0/.6)` | Voile de `backdrop="dim"` |
| `--litha-backdrop-blur` | `rgb(247 240 220/.35)` | `rgb(34 26 21/.4)` | Voile de `backdrop="blur"` (flou de 6 px) |
| `--litha-size` | `clamp(120px, 18vmin, 200px)` | — | Largeur de la machine (`size="sm"` : `clamp(96px, 13vmin, 150px)` ; `lg` : `clamp(160px, 26vmin, 280px)`) |
| `--litha-font` | pile système | — | `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` |
| `--litha-font-mono` | pile système | — | `ui-monospace, Menlo, Consolas, monospace` (écran LCD) |

Couleurs fixes du dessin (non thémables, décoratives) : bocal `#FDFBF5`, grains `#5C361E`
(contour `#28180E`), réservoir `#EBF4F0`, eau `#8CC8E4` et `#64AAD2`, goutte `#AAD7F0`,
boutons `#E1E8E2`, voyant éteint `#2F4A3C`, crème de l'étiquette `#FAF5E6`.

En sombre, les contours deviennent clairs (`--litha-ink`) : ils séparent la machine verte de
la page sombre ; le verre est moins blanc pour que le niveau de la boisson reste lisible.

## Contrastes (WCAG AA)

Les textes sont posés sur la page, entourés d'un halo `--litha-bg` : les rapports ci-dessous
sont mesurés contre ce halo. Sur une page très chargée, `backdrop="dim"` ou `"blur"` garantit
un fond uni.

| Paire | Clair | Sombre | Seuil |
|---|---|---|---|
| `--litha-text` sur `--litha-bg` | 12,0:1 | 14,3:1 | 4,5:1 |
| `--litha-muted` sur `--litha-bg` | 6,6:1 | 9,6:1 | 4,5:1 |
| `--litha-success` sur `--litha-bg` | 7,1:1 | 8,6:1 | 4,5:1 |
| `--litha-error` sur `--litha-bg` | 5,1:1 | 7,6:1 | 4,5:1 |
| `--litha-on-primary` sur `--litha-primary` (nom, bouton « Fermer ») | 8,1:1 | 8,1:1 | 4,5:1 |
| `--litha-lcd-text` sur `--litha-lcd` | 12,6:1 | 12,6:1 | 4,5:1 |
| `--litha-lcd-error` sur `--litha-lcd` | 9,4:1 | 9,4:1 | 4,5:1 |
| `--litha-ink` (contours) sur `--litha-bg` | 12,0:1 | 10,4:1 | 3:1 |
| `--litha-ink` sur `--litha-primary` (contour de la machine) | — | 4,9:1 | 3:1 |
| `--litha-primary-hi` (liserés) sur `--litha-primary` | 3,0:1 | 3,0:1 | 3:1 |
| `--litha-focus` sur `--litha-bg` | 7,1:1 | 8,6:1 | 3:1 |

Vérifié aussi par axe-core (WCAG 2.1 A/AA) sur la démo, fenêtre ouverte (`e2e/a11y.spec.ts`).

## Textes

Espaces insécables (U+00A0) avant « : » et « % » en français. Le ☕ est décoratif dans les
annonces.

| Élément | fr | en |
|---|---|---|
| Titre accessible de la fenêtre (`aria-labelledby`, masqué) | Préparation de votre café | Preparing your coffee |
| Nom sur la machine et sur le verre | Litha Espresso | Litha Espresso |
| Sous la machine pendant le chargement | Chargement | Loading |
| Messages tournants (`rotate-messages`, toutes les 2 s) | Mouture en cours · On tasse le café · L'eau chauffe · Extraction en cours · Encore une gorgée de patience | Grinding the beans · Tamping the coffee · Heating the water · Extracting · One more sip of patience |
| Message par défaut de l'écran LCD | Le café infuse, vos données aussi. | The coffee is brewing, and so is your data. |
| Message court (mouvements réduits) | Ça infuse… | Brewing… |
| Écran LCD, état prêt / erreur | READY / ERROR | READY / ERROR |
| État prêt (titre) | Bon café ☕ | Enjoy your coffee ☕ |
| État prêt (sous-titre) | Prêt à être dégusté | Ready to enjoy |
| État erreur | Oups, le café a débordé… Le chargement a échoué. | Oops, the coffee spilled… Loading failed. |
| Bouton | Fermer | Close |
| `aria-valuetext` (mode déterminé) | Remplissage : 60 % | Filling: 60% |
| Annonces à 25, 50 et 75 % | Remplissage : 25 % | Filling: 25% |
| Annonce état prêt | Bon café | Enjoy your coffee |
| Annonce état erreur | Oups, le café a débordé… Le chargement a échoué. | Oops, the coffee spilled… Loading failed. |

Un message personnalisé trop long pour l'écran (plus de 10 caractères) est tronqué avec « … »
dans la version statique (mouvements réduits) ; il défile en entier sinon.

### Messages RSE (`CSR_MESSAGES`, fondés uniquement sur les 4 faits du cahier des charges §1)

Ils ne s'affichent plus par défaut : l'intégrateur les passe dans `messages` (la démo le fait
sur les pages « Menu » et « À propos »).

| Fait | fr | en |
|---|---|---|
| Torréfaction | Litha Espresso torréfie son café aux granulés de bois. | Litha Espresso roasts its coffee with wood pellets. |
| Emballages | Litha Espresso utilise des emballages biosourcés. | Litha Espresso uses bio-based packaging. |
| Producteurs | Litha Espresso rémunère équitablement les producteurs. | Litha Espresso pays producers fairly. |
| Transport | Le café de Litha Espresso voyage en voilier-cargo. | Litha Espresso's coffee travels by cargo sailboat. |

## Boissons (F16)

Seuls les couleurs et les couches changent, jamais le minutage. Couches du haut vers le bas :

| Boisson | Couches |
|---|---|
| `espresso` | crème (8 unités) sur café |
| `long` | crème (8) sur café long |
| `cappuccino` | cacao (3) sur mousse de lait (16) sur café |

## Responsive (F19)

| Cible | Disposition |
|---|---|
| Mobile portrait (dès **320 px** de large) | Machine au-dessus, textes et bouton en dessous, en colonne. |
| Mobile paysage de faible hauteur (ex. **640 × 360**) | Machine et textes **côte à côte**. |
| Desktop | Colonne centrée. |

- Machine : largeur **`var(--litha-size)`**, par défaut `clamp(120px, 18vmin, 200px)` (120 px
  sur mobile, 162 px sur un écran 1440 × 900) ; `size="sm"` ou `"lg"` pour plus petit ou plus
  grand. Hauteur limitée à `100dvh` moins la place des textes.
- `<dialog>` : largeur ajustée au contenu (`fit-content`), au plus `100vw` moins 16 px,
  hauteur au plus `100dvh` moins 16 px, aucun défilement horizontal (vérifié à 360, 768,
  1440 px et 640 × 360).
- Bouton « Fermer » : au moins **44 × 44 px**.
- Changements de mise en page par **media queries** uniquement.

## Intégration sur n'importe quel site

- Aucun style global : tout est dans le Shadow DOM. Un seul écouteur sur `document`
  (`visibilitychange`, pour mettre en pause animations et son quand l'onglet est masqué),
  ajouté à la connexion de l'élément et retiré à son retrait ; écouteurs, minuteurs, `requestAnimationFrame` et animations nettoyés à la
  fermeture et au retrait de l'élément.
- L'hôte porte `all: initial` : aucune propriété héritée du site (police, couleur, interligne,
  espacement des lettres, casse, `white-space`, et pour le SVG `fill`, `stroke`,
  `paint-order`, `text-anchor`…) n'atteint le composant ; seules les variables `--litha-*`
  et `color-scheme` passent, comme voulu. Une règle du site qui cible explicitement
  `litha-coffee-loader` garde la priorité. Les textes sont en `rem` : ils suivent la taille de
  police racine (réglage d'accessibilité de l'utilisateur) ; le dessin, lui, ne dépend que
  de `--litha-size`. Vérifié par une page au CSS hostile (`body { stroke: blue;
  fill: red; letter-spacing: 5px; text-transform: uppercase; font: italic 100 30px serif… }`) :
  rendu identique au pixel près ; avant `all: initial`, le `stroke` hérité redessinait les
  contours de la machine.
- La fenêtre s'ouvre dans la couche supérieure (`showModal()`) : aucun conflit de `z-index`.

## Performance

Mesures de l'étape 7 (build IIFE minifié, Chrome sous Linux, page d'audit sans autre script,
fenêtre 1280 × 800). Méthode : boucle `requestAnimationFrame` (intervalles entre images),
`PerformanceObserver` (`longtask` et `long-animation-frame`), trace du panneau Performance,
compteurs de timers, `requestAnimationFrame` et listeners, et instantanés du tas.

| Mesure | Résultat |
|---|---|
| Chargement complet (affichage, coulée 6 s en mode auto avec défilement de l'écran LCD, état prêt, fermeture), CPU normal | 59 à 61 images/s ; intervalle médian 16,7 ms ; aucune image au-delà de 25 ms ; **aucune tâche longue** |
| Même chargement, CPU ralenti 4 × (mobile moyen), page déjà utilisée | 60 images/s ; intervalle maximal 16,8 ms ; aucune tâche longue |
| Même chargement, CPU ralenti 4 ×, **premier affichage de la page** (moteur de rendu « à froid ») | 1 ou 2 images entre 37 et 50 ms à l'ouverture ; une tâche de 41 à 57 ms selon les mesures (voir réserve), puis 60 images/s |
| Travail par image pendant l'animation | ≈ 0,9 ms de style, ≈ 0,6 ms de mise en page (boîtes SVG seulement), ≈ 1,2 ms de peinture : environ 3 ms sur 16,7 |
| Propriétés animées | `transform` et `opacity` uniquement (vérifié par `tests/view/styles.test.ts`) |
| Mise en page forcée | Une seule par ouverture, dans `showModal()` (placement du focus par le navigateur) ; aucune lecture de géométrie dans les boucles d'animation |
| 50 ouvertures et fermetures (`LithaLoader` : prêt, erreur, `close()`, `destroy()`) puis 50 `wrap()` (par 5 simultanés, en échec ou plus courts que `show-delay`), deux fois | 0 élément restant, 0 timer, 0 `requestAnimationFrame`, 0 animation, 0 listener sur un élément, `matchMedia`, `document` ou `window` |
| Tas JavaScript après ramasse-miettes | +79 Ko seulement au second tour de 100 chargements (stable) ; aucun objet du loader retenu par la bibliothèque |

**Réserves.**

- Chrome n'accélère pas par le compositeur les transformations d'éléments SVG : chaque image
  repeint la zone de la machine. Le coût mesuré (≈ 3 ms par image) laisse une large marge.
- Premier affichage d'une page sur un appareil lent : la première mise en page du Shadow DOM
  (polices, texte SVG) peut dépasser 50 ms une fois. Les mesures varient de ± 15 ms d'un essai
  à l'autre. Une préparation pendant `show-delay` réduirait ce pic, mais coûterait aussi aux
  chargements trop courts pour être affichés : décision ouverte.
- Après les cycles, le dernier élément fermé peut rester un temps en mémoire, retenu par le
  cache de styles de Blink (`CachedMatchedProperties`, référence `url(#…)`) : cache interne du
  navigateur, borné et remplacé ensuite, et non une fuite de la bibliothèque.
- Étiquette du verre : un seul `<text>` par lettre (ombre, reflet et lettre en `<tspan>`),
  soit 13 éléments texte au lieu de 39 ; rendu identique au pixel près.

Taille (gzip, `npm run size`) : IIFE **14,95 Ko** (son inclus), ESM **13,53 Ko** et son
**1,36 Ko** chargé à la demande (12,94 et 12,91 Ko à l'étape 7, avant les options `exit`,
`size`, `backdrop`, `texts`, `rotate-messages` et le nouveau son) ; maximum 15 Ko, objectif
10 Ko non atteint. Gains : cible ES2022 avec champs privés `#x`
renommés par le minifieur, accesseurs d'attributs générés, tokens écrits une seule fois,
`all: initial` à la place des réinitialisations une à une.

## Durées

| Réglage | Valeur | Effet |
|---|---|---|
| `show-delay` | 300 ms | Rien ne s'affiche si l'opération se termine avant. |
| `min-duration` | 1000 ms | Durée minimale d'affichage. |
| `ready-duration` | **1600 ms** | Durée de l'état final (prêt ou erreur) avant fermeture automatique. |
| τ (mode indéterminé) | 3000 ms | `90 × (1 − e^(−t/τ))` : ≈ 57 % à 3 s, ≈ 73 % à 5 s, ≈ 78 % à 6 s, ≈ 86 % à 9 s ; plafond 90 %. |
| Fermeture automatique | `max(visible + min-duration, final + ready-duration)` | — |
| Fondu de fermeture (`FADE_MS`) | 250 ms | 0 avec `prefers-reduced-motion`. |
| Écran LCD | 1000 ms de pourcentage, puis défilement unique à 80 px/s | Mouvements réduits : alternance toutes les 3000 ms. |
| Démarrage | 300 ms | Le voyant s'allume (deux clignotements) avant la coulée. |
| Apparition du filet | 350 ms | Le café apparaît quand le filet atteint le fond. |

**État prêt** (temps depuis `finish()`) : le café monte à 100 % et le filet se détache
(0–300 ms), puis le verre rebondit (300–700), le reflet le traverse (350–850), la vapeur
apparaît (300–800, puis en boucle), « Bon café ☕ » grandit (300–850) et « Prêt à être
dégusté » apparaît (750–1000). La séquence est complète vers **1000 ms**, ce qui laisse
environ **600 ms** de lecture avant le fondu (`ready-duration` 1600 ms).
