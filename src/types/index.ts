// Rôle : types publics (attributs, options, callbacks, détails d'événements, thème, boissons),
// déclarations seules.
// Imports autorisés : aucun.
// Exigences : F3–F18 (API publique typée).

export type LithaMode = "auto" | "determinate" | "indeterminate";
export type LithaLang = "fr" | "en";
export type LithaDrink = "espresso" | "long" | "cappuccino";
export type LithaCloseReason = "auto" | "user" | "cancel" | "api" | "replaced" | "early";

/** Clés de l'option `theme` : chacune devient la variable `--litha-<clé en kebab-case>`. */
export type LithaThemeKey =
  | "primary"
  | "primaryDeep"
  | "primaryHi"
  | "onPrimary"
  | "ink"
  | "bg"
  | "text"
  | "muted"
  | "gold"
  | "steel"
  | "glass"
  | "lcd"
  | "lcdText"
  | "lcdError"
  | "powerLight"
  | "coffee"
  | "coffeeLong"
  | "crema"
  | "milkFoam"
  | "cocoa"
  | "success"
  | "error"
  | "focus"
  | "backdrop"
  | "font"
  | "fontMono";

export type LithaTheme = Partial<Record<LithaThemeKey, string>>;

export interface LithaProgressDetail {
  readonly progress: number;
}

export interface LithaErrorDetail {
  readonly error: unknown;
}

export interface LithaCloseDetail {
  readonly reason: LithaCloseReason;
}

/** Événements DOM émis par <litha-coffee-loader>. */
export interface LithaEventMap {
  "litha-show": CustomEvent<null>;
  "litha-progress": CustomEvent<LithaProgressDetail>;
  "litha-ready": CustomEvent<null>;
  "litha-error": CustomEvent<LithaErrorDetail>;
  "litha-cancel": CustomEvent<null>;
  "litha-close": CustomEvent<LithaCloseDetail>;
}
