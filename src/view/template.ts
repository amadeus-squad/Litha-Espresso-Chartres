// Rôle : contenu du Shadow DOM : <dialog>, titre accessible, machine (écran LCD), textes
// sous la machine (« Loading », état prêt, erreur), région live, bouton « Fermer » ; expose les ::part()
// (dialog, machine, glass, coffee, message, close-button).
// Imports autorisés : core/, a11y/, types/ (et les autres fichiers de view/).
// Exigences : F1, F2, F7, F8, F11, F12.
import { machineSvg } from "./machine";

/**
 * Contenu du <dialog>. Les textes (titre, nom de la machine, message, bouton) sont posés par
 * l'élément selon `lang` ; les couches de la boisson selon `drink`. Le titre et le message
 * complet sont visuellement masqués : ils donnent le nom et la description de la fenêtre.
 */
export function createTemplate(drinkLayers: string, brand: string): string {
  return `<dialog part="dialog" class="dialog" aria-labelledby="litha-title" aria-describedby="litha-desc" data-state="closed">
<h2 class="sr" id="litha-title"></h2><p class="sr" id="litha-desc"></p><p class="sr live" aria-live="polite"></p>
<div class="layout">
<div class="scene" role="progressbar" aria-labelledby="litha-title" aria-valuemin="0" aria-valuemax="100">${machineSvg(drinkLayers, brand)}</div>
<div class="text">
<div class="status">
<p class="loading" aria-hidden="true"><span class="lt"></span><span class="dots"><i></i><i style="animation-delay:.125s"></i><i style="animation-delay:.25s"></i></span></p>
<div class="done"><p class="rt"></p><p class="rs"></p></div>
<p class="err"></p>
</div>
<button part="close-button" class="close" type="button" hidden></button>
</div>
</div>
</dialog>`;
}
