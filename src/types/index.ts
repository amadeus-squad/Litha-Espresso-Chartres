// Rôle : types publics (attributs, options, callbacks, détails d'événements, thème, boissons),
// déclarations seules.
// Imports autorisés : aucun.
// Exigences : F3–F18 (API publique typée).

export type LithaMode = "auto" | "determinate" | "indeterminate";
export type LithaLang = "fr" | "en";
export type LithaDrink = "espresso" | "long" | "cappuccino";
export type LithaCloseReason = "auto" | "user" | "cancel" | "api" | "replaced" | "early";
/** Fin du chargement : état prêt animé (`"ready"`) ou disparition immédiate (`"instant"`). */
export type LithaExit = "ready" | "instant";
/** Taille de la machine : `sm`, `md` (défaut, clamp(120px, 18vmin, 200px)) ou `lg`. */
export type LithaSize = "sm" | "md" | "lg";
/** Fond derrière la fenêtre : transparent (défaut), assombri ou flouté ; la page reste bloquée. */
export type LithaBackdrop = "none" | "dim" | "blur";

/** Textes remplaçables (option et propriété `texts`) ; les autres gardent la langue `lang`. */
export interface LithaTexts {
  /** Titre accessible de la fenêtre (non affiché). */
  title?: string;
  /** Libellé sous la machine (« Chargement »). */
  loading?: string;
  /** État prêt (« Bon café ☕ »). */
  ready?: string;
  /** Sous-titre de l'état prêt. */
  readySubtitle?: string;
  /** Message de l'état erreur. */
  error?: string;
  /** Bouton « Fermer ». */
  close?: string;
  /** Messages en rotation avec `rotateMessages`. */
  rotating?: readonly string[];
}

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
  | "backdropBlur"
  | "size"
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

/** Options de `new LithaLoader(options)` et de `LithaLoader.wrap(promise, options)`. */
export interface LithaLoaderOptions {
  /** Attribut `mode` (défaut `"auto"`). */
  mode?: LithaMode;
  /** Attribut `show-delay`, en ms (défaut 300). */
  showDelay?: number;
  /** Attribut `min-duration`, en ms (défaut 1000). */
  minDuration?: number;
  /** Attribut `ready-duration`, en ms (défaut 1600). */
  readyDuration?: number;
  /** Attribut `auto-close` (défaut `false`). */
  autoClose?: boolean;
  /** Attribut `dismissible` (défaut `false`). */
  dismissible?: boolean;
  /** Attribut `lang` (défaut `"fr"`). */
  lang?: LithaLang;
  /** Attribut `drink` (défaut `"espresso"`). */
  drink?: LithaDrink;
  /** Attribut `sound` (défaut `false`). */
  sound?: boolean;
  /** Attribut `volume`, 0–1 (défaut 0,5). */
  volume?: number;
  /** Attribut `exit` (défaut `"ready"`). */
  exit?: LithaExit;
  /** Attribut `size` (défaut `"md"`). */
  size?: LithaSize;
  /** Attribut `backdrop` (défaut `"none"`). */
  backdrop?: LithaBackdrop;
  /** Attribut `rotate-messages` : messages humoristiques toutes les 2 s sous la machine (défaut `false`). */
  rotateMessages?: boolean;
  /** Textes remplaçables (libellé, état prêt, erreur, bouton…). */
  texts?: LithaTexts;
  /** Converti en variables `--litha-*` sur l'élément. */
  theme?: LithaTheme;
  /** Le premier message remplace le message par défaut de l'écran LCD. */
  messages?: readonly string[];
  /** `false` retire le message par défaut (défaut `true`). */
  defaultMessages?: boolean;
  /** Pour `wrap()`, propre à chaque appel : la promesse se règle après la fermeture (défaut `false`). */
  waitForClose?: boolean;
  /** Appelé avec `litha-show`. */
  onShow?: () => void;
  /** Appelé avec `litha-ready`. */
  onReady?: () => void;
  /** Appelé avec `litha-error`, avec `detail.error`. */
  onError?: (error: unknown) => void;
  /** Appelé avec `litha-cancel`. */
  onCancel?: () => void;
  /** Appelé avec `litha-close`, avec `detail.reason`. */
  onClose?: (reason: LithaCloseReason) => void;
}
