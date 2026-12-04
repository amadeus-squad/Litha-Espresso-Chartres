// Rôle : constantes partagées : nom de balise, noms d'événements, valeurs par défaut
// (show-delay, min-duration, ready-duration), τ = 3000 ms, plafond 90 %.
// Imports autorisés : aucun (core/ est pur, ni DOM ni timer).
// Exigences : F4, F10, F12, F13.

/** Nom de la balise du Web Component. */
export const TAG_NAME = "litha-coffee-loader";
/** Alias de la balise, enregistré aussi : <litha-loader>. */
export const ALIAS_TAG_NAME = "litha-loader";

/** Noms des événements DOM (CustomEvent, bubbles et composed). */
export const EVENTS = {
  show: "litha-show",
  progress: "litha-progress",
  ready: "litha-ready",
  error: "litha-error",
  cancel: "litha-cancel",
  close: "litha-close",
} as const;

/** Raisons de fermeture transmises dans `litha-close` (`detail.reason`) et à `onClose`. */
export const CLOSE_REASONS = ["auto", "user", "cancel", "api", "replaced", "early"] as const;

/** États de la machine (core/scheduler.ts). */
export const STATES = ["idle", "pending", "brewing", "ready", "error", "closing", "closed"] as const;

export const MODES = ["auto", "determinate", "indeterminate"] as const;
export const LANGS = ["fr", "en"] as const;
export const DRINK_NAMES = ["espresso", "long", "cappuccino"] as const;
export const EXITS = ["ready", "instant"] as const;
export const SIZES = ["sm", "md", "lg"] as const;
export const BACKDROPS = ["none", "dim", "blur"] as const;

/** Valeurs par défaut des attributs. */
export const DEFAULTS = {
  showDelay: 300,
  minDuration: 1000,
  readyDuration: 1600,
  mode: "auto",
  lang: "fr",
  drink: "espresso",
  exit: "ready",
  size: "md",
  backdrop: "none",
  volume: 0.5,
} as const;

/** Coupure du son quand la fenêtre disparaît : fondu de 60 ms (≤ 80 ms), puis arrêt. */
export const SOUND_FADE_MS = 60;

/** Rotation des messages humoristiques sous la machine (`rotate-messages`), en ms. */
export const ROTATE_MS = 2000;

/** τ de la courbe indéterminée 90 × (1 − e^(−t/τ)), en ms. */
export const TAU_MS = 3000;
/** Plafond du mode indéterminé, en %, jamais dépassé avant finish(). */
export const INDETERMINATE_CAP = 90;
/** Durée du fondu de fermeture, en ms (la vue passe 0 avec prefers-reduced-motion). */
export const FADE_MS = 250;
/** Paliers annoncés par la région live (mode déterminé). */
export const MILESTONES = [25, 50, 75] as const;

export const PROGRESS_MIN = 0;
export const PROGRESS_MAX = 100;
