// Rôle : annonces aria-live="polite" modérées : paliers 25 / 50 / 75 % (mode déterminé),
// état prêt et état erreur ; jamais à chaque 1 %, jamais deux fois le même palier, et le
// message de l'écran LCD n'est jamais annoncé.
// Imports autorisés : types/ en type-only uniquement.
// Exigences : F3, F7, F11 (accessibilité, CLAUDE.md §7).

/**
 * Plus haut palier franchi au-dessus du dernier palier annoncé, ou 0 s'il n'y en a pas.
 * Un saut de 10 % à 80 % n'annonce donc que 75 %, une seule fois.
 */
export function crossedMilestone(milestones: readonly number[], announced: number, level: number): number {
  let crossed = 0;
  for (const m of milestones) if (m > announced && m <= level) crossed = m;
  return crossed;
}

/** Annonce polie : remplace le texte de la région live (vidée à chaque nouveau chargement). */
export function announce(region: Element, text: string): void {
  region.textContent = text;
}
