// Rôle : entrée publique du paquet ; ré-exporte l'API (élément, LithaLoader, types) et
// enregistre <litha-coffee-loader> de façon protégée (aucun accès DOM à l'import, SSR).
// Imports autorisés : view/, loader/, core/ et types/.
// Exigences : F1–F19 (point d'entrée), compatibilité SSR (CLAUDE.md §2).
import { ALIAS_TAG_NAME, TAG_NAME } from "./core/constants";
import type { LithaEventMap } from "./types";
import { LithaCoffeeLoaderElement } from "./view/element";

export { LithaCoffeeLoaderElement };
export { ALIAS_TAG_NAME, CLOSE_REASONS, EVENTS, TAG_NAME } from "./core/constants";
export { CSR_MESSAGES, ROTATING_MESSAGES } from "./core/messages";
export { LithaLoader } from "./loader/loader";
export type * from "./types";

if (typeof customElements !== "undefined") {
  if (!customElements.get(TAG_NAME)) customElements.define(TAG_NAME, LithaCoffeeLoaderElement);
  // Alias facultatif : <litha-loader> (même composant ; une classe ne peut être définie qu'une fois).
  if (!customElements.get(ALIAS_TAG_NAME)) customElements.define(ALIAS_TAG_NAME, class extends LithaCoffeeLoaderElement {});
}

declare global {
  interface HTMLElementTagNameMap {
    "litha-coffee-loader": LithaCoffeeLoaderElement;
    "litha-loader": LithaCoffeeLoaderElement;
  }
  interface HTMLElementEventMap extends LithaEventMap {}
}
