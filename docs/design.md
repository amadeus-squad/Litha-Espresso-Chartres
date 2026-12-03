# Design — litha-coffee-loader

> Référence fonctionnelle : `docs/cahier-des-charges.md` (§8 scène, §9.3 accessibilité,
> §9.6 responsive, §10 identité visuelle). Toutes les couleurs passent **uniquement** par
> les variables `--litha-*` et restent des **valeurs par défaut à ajuster**.

## Identité visuelle

- **Aux couleurs de Litha Espresso** : corps de la machine **vert `#005C35`**, texte
  **blanc**. Ce vert a été relevé sur le logo de l'entreprise et reste **approximatif** :
  ce n'est **pas** une valeur officielle.
- Le logo n'est **pas** reproduit : seul le nom « Litha Espresso » est écrit, en texte
  simple, sur la machine.
- Le reste de la palette (bruns, crème) sert le café et le fond.

## Palette et tokens `--litha-*`

Colonne « Origine » : **départ** = valeur de départ conservée ; **corrigée** = valeur de
départ qui échouait au contraste et a été ajustée ; **ajoutée** = token nécessaire absent
des valeurs de départ.

### Thème clair (défaut)

| Token | Valeur | Rôle | Origine |
|---|---|---|---|
| `--litha-primary` | `#005C35` | Corps de la machine, fond du bouton « Fermer » | départ (obligatoire) |
| `--litha-on-primary` | `#FFFFFF` | Nom « Litha Espresso », texte du bouton | départ (obligatoire) |
| `--litha-machine-stroke` | `#005C35` | Contour de la machine et du bouton (identique au corps en clair) | ajoutée |
| `--litha-bg` | `#F6EFE6` | Fond de la fenêtre (crème) | départ |
| `--litha-surface` | `#F6EFE6` | Fond de la scène | départ |
| `--litha-text` | `#2D0E03` | Titre et messages | ajoutée (reprend le café) |
| `--litha-coffee` | `#2D0E03` | Café (espresso, cappuccino), grains | départ |
| `--litha-coffee-long` | `#6B3A1E` | Café long | ajoutée |
| `--litha-crema` | `#B5742F` | Crème | **corrigée** (départ `#E39F54` : 1,97:1) |
| `--litha-milk-foam` | `#F3E6D3` | Mousse de lait (cappuccino) | ajoutée |
| `--litha-cocoa` | `#7B4A2A` | Fine couche de cacao sur la mousse | ajoutée |
| `--litha-steel` | `#908781` | Pièces métalliques | départ |
| `--litha-tray` | `#8E8682` | Égouttoir | **corrigée** (départ `#9A938F` : 2,65:1) |
| `--litha-glass-stroke` | `#7A716B` | Contour du verre | ajoutée |
| `--litha-power-light` | `#9BE3B5` | Anneau lumineux allumé | ajoutée |
| `--litha-success` | `#2D794D` | Texte « Bon café ☕ » | ajoutée (vert de succès) |
| `--litha-error` | `#8F5A1C` | Texte et pictogramme d'erreur | **corrigée** (départ `#C9822B` : 2,74:1) |
| `--litha-focus` | `#005C35` | Anneau de focus | ajoutée |

### Thème sombre (`prefers-color-scheme: dark`)

| Token | Valeur | Rôle | Origine |
|---|---|---|---|
| `--litha-primary` | `#005C35` | Corps de la machine, fond du bouton | départ (obligatoire, inchangé) |
| `--litha-on-primary` | `#FFFFFF` | Nom « Litha Espresso », texte du bouton | départ |
| `--litha-machine-stroke` | `#2E8B57` | Contour de la machine et du bouton | **ajoutée pour corriger** le corps (1,95:1 sur la carte) |
| `--litha-bg` | `#1E1714` | Fond de la fenêtre | départ |
| `--litha-surface` | `#2A201B` | Fond de la scène (carte) | départ |
| `--litha-text` | `#F3E9DD` | Titre et messages | départ |
| `--litha-coffee` | `#A06C4A` | Café, grains | **corrigée** (départ `#2D0E03` : 1,12:1 sur la carte) |
| `--litha-coffee-long` | `#B8845C` | Café long | ajoutée |
| `--litha-crema` | `#E39F54` | Crème | départ |
| `--litha-milk-foam` | `#F3E6D3` | Mousse de lait | ajoutée |
| `--litha-cocoa` | `#C08A5E` | Cacao | ajoutée |
| `--litha-steel` | `#908781` | Pièces métalliques | départ |
| `--litha-tray` | `#9A938F` | Égouttoir | départ |
| `--litha-glass-stroke` | `#B3AAA4` | Contour du verre | ajoutée |
| `--litha-power-light` | `#9BE3B5` | Anneau lumineux allumé | ajoutée |
| `--litha-success` | `#7CC49A` | Texte « Bon café ☕ » | ajoutée |
| `--litha-error` | `#C9822B` | Texte et pictogramme d'erreur | départ |
| `--litha-focus` | `#7CC49A` | Anneau de focus | ajoutée |

`--litha-font` : pile de polices système (`system-ui, -apple-system, "Segoe UI", Roboto,
sans-serif`), identique dans les deux thèmes ; aucune police externe.

## Contrastes (WCAG AA)

Seuils : **texte ≥ 4,5:1**, **éléments graphiques ≥ 3:1**. Ratios calculés avec la formule
de luminance relative WCAG 2.x.

### Thème clair

| Paire | Premier plan / fond | Ratio | Seuil | Résultat |
|---|---|---|---|---|
| Texte / fond | `#2D0E03` / `#F6EFE6` | 15,66:1 | 4,5 | ✔ |
| « Litha Espresso » / machine | `#FFFFFF` / `#005C35` | 8,13:1 | 4,5 | ✔ |
| Texte du bouton / bouton | `#FFFFFF` / `#005C35` | 8,13:1 | 4,5 | ✔ |
| Succès / fond | `#2D794D` / `#F6EFE6` | 4,66:1 | 4,5 | ✔ |
| Erreur / fond | `#8F5A1C` / `#F6EFE6` | 5,05:1 | 4,5 | ✔ |
| Machine / fond | `#005C35` / `#F6EFE6` | 7,13:1 | 3 | ✔ |
| Bouton / fond | `#005C35` / `#F6EFE6` | 7,13:1 | 3 | ✔ |
| Café / fond | `#2D0E03` / `#F6EFE6` | 15,66:1 | 3 | ✔ |
| Crème / fond | `#B5742F` / `#F6EFE6` | 3,34:1 | 3 | ✔ |
| Café long / fond | `#6B3A1E` / `#F6EFE6` | 8,18:1 | 3 | ✔ |
| Cacao / fond | `#7B4A2A` / `#F6EFE6` | 6,45:1 | 3 | ✔ |
| Mousse de lait / fond | `#F3E6D3` / `#F6EFE6` | 1,08:1 | 3 | ✖ compensé (voir ci-dessous) |
| Acier / fond | `#908781` / `#F6EFE6` | 3,08:1 | 3 | ✔ |
| Égouttoir / fond | `#8E8682` / `#F6EFE6` | 3,13:1 | 3 | ✔ |
| Contour du verre / fond | `#7A716B` / `#F6EFE6` | 4,18:1 | 3 | ✔ |
| Focus / fond | `#005C35` / `#F6EFE6` | 7,13:1 | 3 | ✔ |
| Anneau lumineux / machine | `#9BE3B5` / `#005C35` | 5,44:1 | 3 | ✔ |

### Thème sombre

| Paire | Premier plan / fond | Ratio | Seuil | Résultat |
|---|---|---|---|---|
| Texte / fond | `#F3E9DD` / `#1E1714` | 14,74:1 | 4,5 | ✔ |
| Texte / carte | `#F3E9DD` / `#2A201B` | 13,26:1 | 4,5 | ✔ |
| « Litha Espresso » / machine | `#FFFFFF` / `#005C35` | 8,13:1 | 4,5 | ✔ |
| Succès / fond | `#7CC49A` / `#1E1714` | 8,60:1 | 4,5 | ✔ |
| Succès / carte | `#7CC49A` / `#2A201B` | 7,74:1 | 4,5 | ✔ |
| Erreur / fond | `#C9822B` / `#1E1714` | 5,65:1 | 4,5 | ✔ |
| Erreur / carte | `#C9822B` / `#2A201B` | 5,08:1 | 4,5 | ✔ |
| Machine / carte | `#005C35` / `#2A201B` | 1,95:1 | 3 | ✖ compensé (voir ci-dessous) |
| Contour machine / carte | `#2E8B57` / `#2A201B` | 3,75:1 | 3 | ✔ |
| Contour bouton / fond | `#2E8B57` / `#1E1714` | 4,16:1 | 3 | ✔ |
| Café / carte | `#A06C4A` / `#2A201B` | 3,59:1 | 3 | ✔ |
| Crème / carte | `#E39F54` / `#2A201B` | 7,08:1 | 3 | ✔ |
| Café long / carte | `#B8845C` / `#2A201B` | 4,92:1 | 3 | ✔ |
| Cacao / carte | `#C08A5E` / `#2A201B` | 5,33:1 | 3 | ✔ |
| Mousse de lait / carte | `#F3E6D3` / `#2A201B` | 12,92:1 | 3 | ✔ |
| Acier / carte | `#908781` / `#2A201B` | 4,52:1 | 3 | ✔ |
| Égouttoir / carte | `#9A938F` / `#2A201B` | 5,26:1 | 3 | ✔ |
| Contour du verre / carte | `#B3AAA4` / `#2A201B` | 6,97:1 | 3 | ✔ |
| Focus / fond | `#7CC49A` / `#1E1714` | 8,60:1 | 3 | ✔ |
| Focus / carte | `#7CC49A` / `#2A201B` | 7,74:1 | 3 | ✔ |
| Anneau lumineux / machine | `#9BE3B5` / `#005C35` | 5,44:1 | 3 | ✔ |

### Corrections et compensations

- **Crème (clair)** : `#E39F54` → `#B5742F` (1,97 → 3,34:1). La crème forme la surface du
  café : c'est elle qui montre le niveau. Elle garde `#E39F54` en thème sombre (7,08:1).
- **Égouttoir (clair)** : `#9A938F` → `#8E8682` (2,65 → 3,13:1).
- **Erreur (clair)** : `#C9822B` → `#8F5A1C` (2,74 → 5,05:1), même teinte ambre, plus
  sombre ; un seul token pour le texte et le pictogramme. L'ambre de départ est conservé en
  thème sombre (5,08:1).
- **Café (sombre)** : `#2D0E03` → `#A06C4A` (1,12 → 3,59:1) : un café très sombre
  disparaîtrait sur la carte sombre.
- **Machine (sombre)** : le corps **reste `#005C35`** (couleur obligatoire) ; il est entouré
  d'un contour `--litha-machine-stroke` `#2E8B57` (3,75:1), également utilisé comme bordure
  du bouton « Fermer ».
- **Mousse de lait (clair)** : une mousse claire ne peut pas contraster avec un fond crème.
  La limite visible du niveau est portée par la **couche de cacao** posée sur la mousse
  (6,45:1) et par le contour du verre (4,18:1).
- **Acier (clair)** : 3,08:1, conforme mais à la limite ; ne pas l'éclaircir.

## Textes

Espaces insécables (U+00A0) avant « : » et « % » en français. Le ☕ est décoratif
(`aria-hidden="true"`) dans les annonces.

| Élément | fr | en |
|---|---|---|
| Titre de la fenêtre (`aria-labelledby`) | Préparation de votre café | Preparing your coffee |
| Nom sur la machine | Litha Espresso | Litha Espresso |
| État prêt | Bon café ☕ | Enjoy your coffee ☕ |
| État erreur | Oups, le café a débordé… Le chargement a échoué. | Oops, the coffee spilled… Loading failed. |
| Bouton | Fermer | Close |
| `aria-valuetext` (mode déterminé) | Remplissage : 60 % | Filling: 60% |
| Annonce à 25 % | Remplissage : 25 % | Filling: 25% |
| Annonce à 50 % | Remplissage : 50 % | Filling: 50% |
| Annonce à 75 % | Remplissage : 75 % | Filling: 75% |
| Annonce état prêt | Bon café | Enjoy your coffee |
| Annonce état erreur | Oups, le café a débordé… Le chargement a échoué. | Oops, the coffee spilled… Loading failed. |

### Messages RSE (fondés uniquement sur les 4 faits du cahier des charges §1)

| Fait | fr | en |
|---|---|---|
| 1. Torréfaction aux granulés de bois | Litha Espresso torréfie son café aux granulés de bois. | Litha Espresso roasts its coffee with wood pellets. |
| 2. Emballages biosourcés | Litha Espresso utilise des emballages biosourcés. | Litha Espresso uses bio-based packaging. |
| 3. Rémunération équitable des producteurs | Litha Espresso rémunère équitablement les producteurs. | Litha Espresso pays producers fairly. |
| 4. Transport par voilier-cargo | Le café de Litha Espresso voyage en voilier-cargo. | Litha Espresso's coffee travels by cargo sailboat. |

### Messages humoristiques

Ils n'affirment rien sur l'entreprise.

| # | fr | en |
|---|---|---|
| 1 | On moud les octets, ça arrive… | Grinding the bytes, almost there… |
| 2 | Le café infuse, vos données aussi. | The coffee is brewing, and so is your data. |
| 3 | Patience : un bon espresso ne se presse pas. | Patience: a good espresso can't be rushed. |
| 4 | Le temps d'une gorgée, et c'est prêt. | Just one sip, and it's ready. |

## Machine

- **Originale**, 2D à plat, inspirée des machines professionnelles, sans copier de modèle
  existant ; SVG léger dessiné à la main, inline, avec `viewBox` et sans taille fixe en
  pixels.
- **Corps** vert `--litha-primary` ; **« Litha Espresso »** en texte simple blanc
  (`--litha-on-primary`, police système), **sans logo**.
- **Trémie** en haut, où tombent quelques **grains** (`--litha-coffee`) au démarrage.
- **Groupe** et **bec verseur** en acier (`--litha-steel`) ; le **filet** de café coule du
  bec vers le verre.
- **Anneau lumineux** de mise en marche (`--litha-power-light`) qui s'allume au démarrage.
- **Égouttoir** (`--litha-tray`) sous le verre.
- Partie exposée : `::part(machine)`.

## Verre

- **Verre transparent** (pas une tasse) : gobelet **légèrement évasé** vers le haut, **fond
  épais**, **sans anse** ; contour `--litha-glass-stroke`. Parties exposées :
  `::part(glass)` et `::part(coffee)`.
- **`clipPath` statique** en forme de l'intérieur du verre ; il ne bouge jamais.
- Le **café** est un rectangle déplacé en **`translateY`** à l'intérieur du `clipPath`
  (vide : décalé sous le verre ; plein : en place). **Pas de `scaleY`**, qui déformerait la
  surface et la crème.
- La **couche de crème** (ou de mousse) est solidaire du rectangle et monte avec lui.
- Tout élément SVG transformé utilise `transform-box: fill-box` avec un `transform-origin`
  explicite. Seuls `transform` et `opacity` sont animés.

## Boissons (F16)

Seules les couches et les couleurs changent ; le timing est identique.

| Boisson | Couches, du bas vers le haut |
|---|---|
| `espresso` (défaut) | café `--litha-coffee` + fine couche de crème `--litha-crema` |
| `long` | café long `--litha-coffee-long` + fine couche de crème `--litha-crema` |
| `cappuccino` | café `--litha-coffee` + épaisse mousse de lait `--litha-milk-foam` + fine couche de cacao `--litha-cocoa` |

## Scène

| Étape | Description |
|---|---|
| 1. Démarrage | La machine s'allume (anneau lumineux), quelques grains tombent dans la trémie, une légère vapeur s'échappe. |
| 2. Coulée | Le filet de café coule et le verre se remplit selon la progression ; la crème (ou la mousse de lait du cappuccino) monte avec le café. |
| 3. Attente prolongée | Messages changeants toutes les 3000 ms et détails vivants : gouttes, vapeur, grains. |
| 4. Café prêt | Verre plein, « Bon café ☕ », célébration discrète. |
| 5. Erreur | « Oups, le café a débordé… Le chargement a échoué. », sans effet alarmant (ni rouge vif, ni secousse). |
| 6. Fermeture | La fenêtre disparaît en fondu d'opacité. |

### `prefers-reduced-motion: reduce`

- Pas de boucle : ni vapeur animée, ni grains qui tombent, ni gouttes répétées.
- Le niveau du verre suit toujours la progression (c'est l'information), avec des
  transitions courtes.
- Messages changés sans animation ; pas de fondu de fermeture (durée 0).
- Pas de célébration animée : l'état prêt s'affiche directement.

## Responsive (F19)

| Cible | Disposition |
|---|---|
| Mobile portrait (dès **320 px** de large) | Machine et verre au-dessus, texte et bouton en dessous, en colonne. |
| Mobile paysage de faible hauteur (ex. **640 × 360**) | Machine et texte **côte à côte**. |
| Desktop | Colonne centrée, largeur maximale de la fenêtre. |

- `<dialog>` : largeur **`min(92vw, 420px)`**, hauteur maximale **`100dvh` moins une
  marge**, aucun défilement horizontal.
- SVG : `width: 100%`, hauteur limitée en `vh`/`dvh`.
- Bouton « Fermer » : au moins **44 × 44 px**.
- Changements de mise en page par **media queries** uniquement, jamais par une animation de
  dimensions.

## Durées

| Réglage | Valeur | Effet |
|---|---|---|
| `show-delay` | 300 ms | Rien ne s'affiche si l'opération se termine avant. |
| `min-duration` | 1000 ms | Durée minimale d'affichage. |
| `ready-duration` | 1200 ms | Durée de l'état final (prêt ou erreur) avant fermeture automatique. |
| τ (mode indéterminé) | 3000 ms | `90 × (1 − e^(−t/τ))` : ≈ 57 % à 3 s, ≈ 73 % à 5 s, ≈ 78 % à 6 s, ≈ 86 % à 9 s ; plafond 90 %. |
| Rotation des messages | 3000 ms | Changement du message affiché. |
| Fermeture automatique | `max(visible + min-duration, final + ready-duration)` | — |
| Fondu de fermeture (`FADE_MS`) | 250 ms | 0 avec `prefers-reduced-motion`. |

Les durées de la célébration et des détails de la scène ne sont pas fixées par le
cahier des charges ; elles seront définies à l'étape de la vue.
