// Rôle : attributs ARIA : role="progressbar", aria-valuemin/max, aria-valuenow et
// aria-valuetext (« Remplissage : 60 % ») uniquement en mode déterminé ; aria-labelledby.
// Imports autorisés : types/ en type-only uniquement.
// Exigences : F1, F3, F15 (accessibilité, CLAUDE.md §7).

/**
 * Mode déterminé : aria-valuenow (entier) et aria-valuetext (texte localisé, fourni par la
 * vue). Mode indéterminé : les deux sont retirés, comme le demande ARIA pour une
 * progressbar dont la valeur est inconnue.
 */
export function setProgressAria(el: Element, determinate: boolean, value: number, valueText: string): void {
  if (determinate) {
    el.setAttribute("aria-valuenow", String(Math.round(value)));
    el.setAttribute("aria-valuetext", valueText);
  } else {
    el.removeAttribute("aria-valuenow");
    el.removeAttribute("aria-valuetext");
  }
}
