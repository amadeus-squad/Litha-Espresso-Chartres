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

- **Aux couleurs de Litha Espresso** : machine **verte `#005C35`**, texte **blanc**, contours
  brun foncé `#3A2A22`, liseré doré `#E1BD8F`. Ce vert a été relevé sur le logo de
  l'entreprise et reste **approximatif** : ce n'est **pas** une valeur officielle.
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
| Étiquette du verre | « Litha Espresso » enroulé autour du cylindre (rayon 64). Au premier affichage, la largeur réelle de chaque glyphe est mesurée une fois avec la police utilisée (canvas hors écran créé à la demande, jamais à l'import ; résultat en cache), et la taille de police est ajustée pour que l'étiquette ait la largeur de la référence (environ 85 unités) ; sans canvas, largeurs de DejaVu Sans Bold. Chaque lettre suit une légère courbe en sourire, se comprime (`scaleX ≈ cos φ`), s'assombrit et s'estompe vers les bords ; contour crème et ombre foncée décalée pour un effet gravé, dans le vert de la machine. Transformations **calculées une fois** (à la création du gabarit, puis au premier affichage avec les largeurs mesurées), jamais par image. |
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
| « Loading » | `translateY(-4px)` | Trois points en vague (0,98 s, décalés de 125 ms). |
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
- Sous la machine : « Loading » suivi de trois points qui rebondissent en vague (même texte en
  français et en anglais), et rien d'autre pendant le chargement.
- Le message complet est exposé une seule fois aux technologies d'assistance par
  `aria-describedby` sur le `<dialog>` ; il n'est jamais annoncé à répétition.

## Palette et tokens `--litha-*`

Chaque token est écrit `light-dark(clair, sombre)` et l'hôte porte `color-scheme: light dark` :
le thème suit la préférence du système, et `color-scheme: light` ou `dark` sur l'élément le
force. Sans prise en charge de `light-dark()`, seules les valeurs claires s'appliquent.

| Token | Clair | Sombre | Rôle |
|---|---|---|---|
| `--litha-primary` | `#005C35` | `#005C35` | Machine, plateau, bouton « Fermer », étiquette du verre |
| `--litha-primary-deep` | `#003C23` | `#003C23` | Lettres de l'étiquette vers les bords du verre |
| `--litha-primary-hi` | `#28825A` | `#28825A` | Liserés clairs de la tête et du plateau |
| `--litha-on-primary` | `#FFFFFF` | `#FFFFFF` | « Litha Espresso » sur la machine, texte du bouton |
| `--litha-ink` | `#3A2A22` | `#D8C7B3` | Contours, couvercle, porte-filtre, anse |
| `--litha-bg` | `#F7F0DC` | `#221A15` | Carte (fond de la fenêtre) |
| `--litha-text` | `#3A2A22` | `#F3E9DD` | « Loading » et ses points |
| `--litha-muted` | `#6B4E3A` | `#D2BFAC` | « Prêt à être dégusté » |
| `--litha-gold` | `#E1BD8F` | `#E1BD8F` | Liseré doré de la tête |
| `--litha-steel` | `#968C86` | `#968C86` | Tête de groupe |
| `--litha-glass` | `rgb(255 255 255/.27)` | `rgb(255 255 255/.1)` | Verre transparent |
| `--litha-lcd` | `#12241C` | `#12241C` | Fond de l'écran LCD |
| `--litha-lcd-text` | `#7CE3A9` | `#7CE3A9` | Texte de l'écran LCD |
| `--litha-lcd-error` | `#F2B35A` | `#F2B35A` | « ERROR » sur l'écran LCD |
| `--litha-power-light` | `#7CE3A9` | `#7CE3A9` | Voyant allumé et son halo |
| `--litha-coffee` | `#5B3A26` | `#5B3A26` | Café (espresso, cappuccino), filet, flaque |
| `--litha-coffee-long` | `#7A4E33` | `#7A4E33` | Café long |
| `--litha-crema` | `#A87452` | `#C99067` | Crème |
| `--litha-milk-foam` | `#F3E6D3` | `#F3E6D3` | Mousse de lait (cappuccino) |
| `--litha-cocoa` | `#6B3F22` | `#8A5A38` | Cacao sur la mousse (cappuccino) |
| `--litha-success` | `#005C35` | `#7CC49A` | « Bon café ☕ » |
| `--litha-error` | `#8F5A1C` | `#E0A050` | Message d'erreur (ambre) |
| `--litha-focus` | `#005C35` | `#7CC49A` | Anneau de focus |
| `--litha-backdrop` | `rgb(58 42 34/.45)` | `rgb(0 0 0/.6)` | Fond derrière la fenêtre (`::backdrop`) |
| `--litha-font` | pile système | — | `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` |
| `--litha-font-mono` | pile système | — | `ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace` (écran LCD) |

Couleurs fixes du dessin (non thémables, décoratives) : bocal `#FDFBF5`, grains `#5C361E`
(contour `#28180E`), réservoir `#EBF4F0`, eau `#8CC8E4` et `#64AAD2`, goutte `#AAD7F0`,
boutons `#E1E8E2`, voyant éteint `#2F4A3C`, crème de l'étiquette `#FAF5E6`.

En sombre, les contours deviennent clairs (`--litha-ink`) : ils séparent la machine verte de
la carte sombre ; le verre est moins blanc pour que le niveau de la boisson reste lisible.

## Contrastes (WCAG AA)

| Paire | Clair | Sombre | Seuil |
|---|---|---|---|
| `--litha-text` sur `--litha-bg` | 12,0:1 | 14,3:1 | 4,5:1 |
| `--litha-muted` sur `--litha-bg` | 6,7:1 | 9,6:1 | 4,5:1 |
| `--litha-success` sur `--litha-bg` | 7,2:1 | 8,3:1 | 4,5:1 |
| `--litha-error` sur `--litha-bg` | 5,1:1 | 7,6:1 | 4,5:1 |
| `--litha-on-primary` sur `--litha-primary` | 8,1:1 | 8,1:1 | 4,5:1 |
| `--litha-lcd-text` sur `--litha-lcd` | 10,4:1 | 10,4:1 | 4,5:1 |
| `--litha-ink` (contours) sur `--litha-bg` | 12,0:1 | 10,4:1 | 3:1 |
| `--litha-ink` sur `--litha-primary` (contour de la machine) | — | 4,9:1 | 3:1 |
| Surface de la boisson (crème) sur verre vide | 3,6:1 | 4,7:1 | 3:1 |
| Cappuccino : cacao (surface) sur verre vide | 8,1:1 | — | 3:1 |
| `--litha-focus` sur `--litha-bg` | 7,2:1 | 8,3:1 | 3:1 |

## Textes

Espaces insécables (U+00A0) avant « : » et « % » en français. Le ☕ est décoratif dans les
annonces.

| Élément | fr | en |
|---|---|---|
| Titre accessible de la fenêtre (`aria-labelledby`, masqué) | Préparation de votre café | Preparing your coffee |
| Nom sur la machine et sur le verre | Litha Espresso | Litha Espresso |
| Sous la machine pendant le chargement | Loading | Loading |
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
| Mobile paysage de faible hauteur (ex. **640 × 360**) | Machine et textes **côte à côte**, textes plus petits. |
| Desktop | Colonne centrée, largeur maximale de la fenêtre. |

- `<dialog>` : largeur **`min(92vw, 420px)`**, hauteur maximale **`100dvh` moins une
  marge**, aucun défilement horizontal.
- SVG : `width: 100%`, hauteur limitée à `min(58dvh, 470px)` (paysage : `100dvh` moins une marge).
- Bouton « Fermer » : au moins **44 × 44 px**.
- Changements de mise en page par **media queries** uniquement.

## Intégration sur n'importe quel site

- Aucun style global : tout est dans le Shadow DOM ; aucun écouteur sur `document` ou
  `window` ; écouteurs, minuteurs, `requestAnimationFrame` et animations nettoyés à la
  fermeture et au retrait de l'élément.
- Les propriétés héritées que le site pourrait imposer (police, couleur, interligne,
  espacement des lettres, casse, alignement, `white-space`…) sont redéfinies sur le
  `<dialog>`. Tailles en `px`, jamais en `rem` (le `font-size` racine du site n'a pas
  d'effet).
- La fenêtre s'ouvre dans la couche supérieure (`showModal()`) : aucun conflit de `z-index`.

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
