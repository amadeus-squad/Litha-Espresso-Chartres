// Rôle : attributs ARIA : role="progressbar", aria-valuemin/max, aria-valuenow et
// aria-valuetext (« Remplissage : 60 % ») uniquement en mode déterminé ; aria-labelledby.
// Imports autorisés : types/ en type-only uniquement.
// Exigences : F1, F3, F15 (accessibilité, CLAUDE.md §7).

// Version minimale (étape 5) ; aria-valuetext et la région live arrivent à l'étape 6.

/** aria-valuenow uniquement en mode déterminé ; retiré sinon. */
export function setProgressAria(el: Element, determinate: boolean, value: number): void {
  if (determinate) el.setAttribute("aria-valuenow", String(Math.round(value)));
  else el.removeAttribute("aria-valuenow");
}
