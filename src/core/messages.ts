// Rôle : textes par défaut fr/en : message unique de l'écran LCD, faits RSE exportés
// (CSR_MESSAGES, 4 faits uniquement), « Bon café ☕ », message d'erreur bienveillant.
// Imports autorisés : aucun (core/ est pur, ni DOM ni timer).
// Exigences : F7, F11, F12, F15.

// Textes exacts de docs/design.md. Le message par défaut est humoristique et n'affirme rien
// sur l'entreprise ; les messages RSE sont fondés UNIQUEMENT sur les 4 faits du cahier des
// charges (§1) et fournis à l'intégrateur via CSR_MESSAGES.

export type Lang = "fr" | "en";

export interface MessageCatalog {
  /** Titre accessible de la fenêtre (cible de aria-labelledby, visuellement masqué). */
  readonly title: string;
  /** Nom écrit sur la machine et sur le verre. */
  readonly brand: string;
  /** Texte visible sous la machine pendant le chargement (identique en fr et en). */
  readonly loading: string;
  /** Message par défaut de l'écran LCD (défile une fois). */
  readonly message: string;
  /** Version courte du message par défaut (écran LCD, prefers-reduced-motion). */
  readonly messageShort: string;
  /** Titre de l'état prêt. */
  readonly ready: string;
  /** Sous-titre de l'état prêt. */
  readonly readySubtitle: string;
  /** Annonce de l'état prêt (sans l'émoji décoratif). */
  readonly readyAnnouncement: string;
  /** Message d'erreur affiché et annoncé. */
  readonly error: string;
  /** Libellé du bouton « Fermer ». */
  readonly close: string;
  /** Écran LCD à l'état prêt. */
  readonly lcdReady: string;
  /** Écran LCD à l'état erreur. */
  readonly lcdError: string;
}

/** Espace insécable (U+00A0), avant « : » et « % » en français. */
const NBSP = "\u00A0";

/** Textes identiques dans les deux langues (nom de la marque, écran LCD). */
const COMMON = { brand: "Litha Espresso", lcdReady: "READY", lcdError: "ERROR" } as const;

export const MESSAGES: Readonly<Record<Lang, MessageCatalog>> = {
  fr: {
    ...COMMON,
    title: "Préparation de votre café",
    loading: "Chargement",
    message: "Le café infuse, vos données aussi.",
    messageShort: "Ça infuse…",
    ready: "Bon café ☕",
    readySubtitle: "Prêt à être dégusté",
    readyAnnouncement: "Bon café",
    error: "Oups, le café a débordé… Le chargement a échoué.",
    close: "Fermer",
  },
  en: {
    ...COMMON,
    title: "Preparing your coffee",
    loading: "Loading",
    message: "The coffee is brewing, and so is your data.",
    messageShort: "Brewing…",
    ready: "Enjoy your coffee ☕",
    readySubtitle: "Ready to enjoy",
    readyAnnouncement: "Enjoy your coffee",
    error: "Oops, the coffee spilled… Loading failed.",
    close: "Close",
  },
};

/** Les 4 faits RSE (un message par fait), à passer dans `messages` si on veut les afficher. */
export const CSR_MESSAGES: Readonly<Record<Lang, readonly string[]>> = {
  fr: [
    "Litha Espresso torréfie son café aux granulés de bois.",
    "Litha Espresso utilise des emballages biosourcés.",
    "Litha Espresso rémunère équitablement les producteurs.",
    "Le café de Litha Espresso voyage en voilier-cargo.",
  ],
  en: [
    "Litha Espresso roasts its coffee with wood pellets.",
    "Litha Espresso uses bio-based packaging.",
    "Litha Espresso pays producers fairly.",
    "Litha Espresso's coffee travels by cargo sailboat.",
  ],
};

/**
 * Messages humoristiques sous la machine, en rotation toutes les 2 s avec `rotate-messages`
 * (désactivé par défaut). Ils parlent du café, jamais de l'entreprise.
 */
export const ROTATING_MESSAGES: Readonly<Record<Lang, readonly string[]>> = {
  fr: ["Mouture en cours", "On tasse le café", "L'eau chauffe", "Extraction en cours", "Encore une gorgée de patience"],
  en: ["Grinding the beans", "Tamping the coffee", "Heating the water", "Extracting", "One more sip of patience"],
};

/** Pourcentage affiché en texte sous la machine : « 42 % » (fr) ou « 42% » (en). */
export function percentText(lang: unknown, percent: number): string {
  const p = Math.floor(Math.min(100, Math.max(0, percent)));
  return lang === "en" ? `${p}%` : `${p}${NBSP}%`;
}

/** Nombre de caractères visibles sur l'écran LCD sans défilement. */
export const LCD_CHARS = 10;

/** Catalogue de la langue demandée, avec repli sur le français. */
export function getCatalog(lang: unknown): MessageCatalog {
  return lang === "en" ? MESSAGES.en : MESSAGES.fr;
}

/** aria-valuetext et annonces des paliers : « Remplissage : 60 % » / « Filling: 60% ». */
export function fillingText(lang: unknown, percent: number): string {
  const p = Math.round(Math.min(100, Math.max(0, percent)));
  return lang === "en" ? `Filling: ${p}%` : `Remplissage${NBSP}: ${p}${NBSP}%`;
}

/**
 * Message unique de l'écran LCD : le premier message personnalisé non vide remplace le
 * message par défaut ; sans message personnalisé, le défaut, sauf si `useDefaults` est faux
 * (alors null : l'écran n'affiche que le pourcentage).
 */
export function lcdMessage(lang: unknown, custom: unknown, useDefaults: boolean): string | null {
  if (Array.isArray(custom)) {
    for (const m of custom) {
      if (typeof m === "string" && m.trim() !== "") return m.trim();
    }
  }
  return useDefaults ? getCatalog(lang).message : null;
}

/**
 * Version statique de l'écran LCD (prefers-reduced-motion, sans défilement) : la version
 * courte écrite à la main pour le message par défaut, sinon le message tronqué avec « … ».
 */
export function lcdShort(lang: unknown, message: string): string {
  const catalog = getCatalog(lang);
  if (message === catalog.message) return catalog.messageShort;
  const chars = Array.from(message);
  return chars.length <= LCD_CHARS ? message : `${chars.slice(0, LCD_CHARS - 1).join("").trimEnd()}…`;
}
