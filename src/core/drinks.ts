// Rôle : profils des boissons espresso / long / cappuccino (couleurs et couches du verre,
// sans effet sur le timing), données pures ; les types sont définis localement.
// Imports autorisés : aucun (core/ est pur, ni DOM ni timer).
// Exigences : F16.

// Couleurs par défaut de docs/design.md (thèmes clair et sombre). Seules les couches et les
// couleurs changent d'une boisson à l'autre, jamais le timing.

export type DrinkName = "espresso" | "long" | "cappuccino";
export type LayerName = "coffee" | "coffee-long" | "crema" | "milk-foam" | "cocoa";
/** Épaisseur qualitative : la vue la traduit en dimensions SVG. */
export type LayerThickness = "base" | "thin" | "thick";

export interface DrinkLayer {
  readonly name: LayerName;
  readonly cssVar: `--litha-${LayerName}`;
  readonly thickness: LayerThickness;
  /** Couleur par défaut, thème clair. */
  readonly light: string;
  /** Couleur par défaut, thème sombre. */
  readonly dark: string;
}

export interface DrinkProfile {
  readonly name: DrinkName;
  /** Couches du bas vers le haut. */
  readonly layers: readonly DrinkLayer[];
}

const layer = (name: LayerName, thickness: LayerThickness, light: string, dark: string): DrinkLayer => ({
  name,
  cssVar: `--litha-${name}`,
  thickness,
  light,
  dark,
});

const COFFEE = layer("coffee", "base", "#2D0E03", "#A06C4A");
const COFFEE_LONG = layer("coffee-long", "base", "#6B3A1E", "#B8845C");
const CREMA = layer("crema", "thin", "#B5742F", "#E39F54");
const MILK_FOAM = layer("milk-foam", "thick", "#F3E6D3", "#F3E6D3");
const COCOA = layer("cocoa", "thin", "#7B4A2A", "#C08A5E");

export const DRINKS: Readonly<Record<DrinkName, DrinkProfile>> = {
  espresso: { name: "espresso", layers: [COFFEE, CREMA] },
  long: { name: "long", layers: [COFFEE_LONG, CREMA] },
  cappuccino: { name: "cappuccino", layers: [COFFEE, MILK_FOAM, COCOA] },
};

/** Profil de la boisson demandée, avec repli sur l'espresso. */
export function getDrink(name: unknown): DrinkProfile {
  return name === "long" || name === "cappuccino" ? DRINKS[name] : DRINKS.espresso;
}
