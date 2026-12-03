// Rôle : textes par défaut fr/en : messages rotatifs RSE (4 faits uniquement) et
// humoristiques (4 + 4), « Bon café ☕ », message d'erreur bienveillant.
// Imports autorisés : aucun (core/ est pur, ni DOM ni timer).
// Exigences : F7, F11, F12, F15.

// Textes exacts de docs/design.md. Messages RSE fondés UNIQUEMENT sur les 4 faits du cahier
// des charges (§1) ; messages humoristiques sans affirmation sur l'entreprise.

export type Lang = "fr" | "en";

export interface MessageCatalog {
  /** Titre de la fenêtre (cible de aria-labelledby). */
  readonly title: string;
  /** Nom écrit sur la machine. */
  readonly brand: string;
  /** Texte affiché à l'état prêt. */
  readonly ready: string;
  /** Annonce de l'état prêt (sans l'émoji décoratif). */
  readonly readyAnnouncement: string;
  /** Message d'erreur affiché et annoncé. */
  readonly error: string;
  /** Libellé du bouton « Fermer ». */
  readonly close: string;
  /** 4 messages RSE. */
  readonly csr: readonly string[];
  /** 4 messages humoristiques. */
  readonly humor: readonly string[];
}

/** Espace insécable (U+00A0), avant « : » et « % » en français. */
const NBSP = " ";

export const MESSAGES: Readonly<Record<Lang, MessageCatalog>> = {
  fr: {
    title: "Préparation de votre café",
    brand: "Litha Espresso",
    ready: "Bon café ☕",
    readyAnnouncement: "Bon café",
    error: "Oups, le café a débordé… Le chargement a échoué.",
    close: "Fermer",
    csr: [
      "Litha Espresso torréfie son café aux granulés de bois.",
      "Litha Espresso utilise des emballages biosourcés.",
      "Litha Espresso rémunère équitablement les producteurs.",
      "Le café de Litha Espresso voyage en voilier-cargo.",
    ],
    humor: [
      "On moud les octets, ça arrive…",
      "Le café infuse, vos données aussi.",
      `Patience${NBSP}: un bon espresso ne se presse pas.`,
      "Le temps d'une gorgée, et c'est prêt.",
    ],
  },
  en: {
    title: "Preparing your coffee",
    brand: "Litha Espresso",
    ready: "Enjoy your coffee ☕",
    readyAnnouncement: "Enjoy your coffee",
    error: "Oops, the coffee spilled… Loading failed.",
    close: "Close",
    csr: [
      "Litha Espresso roasts its coffee with wood pellets.",
      "Litha Espresso uses bio-based packaging.",
      "Litha Espresso pays producers fairly.",
      "Litha Espresso's coffee travels by cargo sailboat.",
    ],
    humor: [
      "Grinding the bytes, almost there…",
      "The coffee is brewing, and so is your data.",
      "Patience: a good espresso can't be rushed.",
      "Just one sip, and it's ready.",
    ],
  },
};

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
 * Liste de rotation : messages personnalisés d'abord (contexte du sujet national, visibles
 * même pour un chargement court), puis les messages par défaut alternés RSE / humour en
 * commençant par un message RSE. `useDefaults: false` ne garde que les messages personnalisés.
 */
export function buildRotation(lang: unknown, custom: unknown, useDefaults: boolean): string[] {
  const own = Array.isArray(custom)
    ? custom.filter((m): m is string => typeof m === "string").map((m) => m.trim()).filter((m) => m !== "")
    : [];
  if (!useDefaults) return own;
  const { csr, humor } = getCatalog(lang);
  const defaults: string[] = [];
  for (let i = 0; i < Math.max(csr.length, humor.length); i++) {
    if (i < csr.length) defaults.push(csr[i] as string);
    if (i < humor.length) defaults.push(humor[i] as string);
  }
  return [...own, ...defaults];
}

/** Message affiché après `elapsedMs` (changement toutes les `rotationMs`), ou null si la liste est vide. */
export function messageAt(rotation: readonly string[], elapsedMs: number, rotationMs: number): string | null {
  if (rotation.length === 0) return null;
  const index = elapsedMs > 0 ? Math.floor(elapsedMs / rotationMs) % rotation.length : 0;
  return rotation[index] ?? null;
}
