// Rôle : détection et suivi de prefers-reduced-motion pour simplifier les animations
// (pas de boucle, pas de vapeur animée, transitions courtes).
// Imports autorisés : types/ en type-only uniquement.
// Exigences : F2 (accessibilité, CLAUDE.md §7).

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Appelle `callback` tout de suite puis à chaque changement de prefers-reduced-motion.
 * Renvoie la fonction de désabonnement (à appeler au nettoyage).
 */
export function watchReducedMotion(callback: (reduced: boolean) => void): () => void {
  if (typeof matchMedia !== "function") {
    callback(false);
    return () => {};
  }
  const mql = matchMedia(QUERY);
  const onChange = (): void => callback(mql.matches);
  callback(mql.matches);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}
