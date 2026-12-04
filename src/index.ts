// Rôle : entrée publique du paquet ; ré-exporte l'API (élément, LithaLoader, types) et
// enregistre <litha-coffee-loader> de façon protégée (aucun accès DOM à l'import, SSR).
// Imports autorisés : view/, loader/, core/ et types/.
// Exigences : F1–F19 (point d'entrée), compatibilité SSR (CLAUDE.md §2).
import { TAG_NAME } from "./core/constants";
import type { LithaEventMap } from "./types";
import { LithaCoffeeLoaderElement } from "./view/element";

export { LithaCoffeeLoaderElement };
export { CLOSE_REASONS, EVENTS, TAG_NAME } from "./core/constants";
export { CSR_MESSAGES } from "./core/messages";
export { LithaLoader } from "./loader/loader";
export type * from "./types";

if (typeof customElements !== "undefined" && !customElements.get(TAG_NAME)) {
  customElements.define(TAG_NAME, LithaCoffeeLoaderElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "litha-coffee-loader": LithaCoffeeLoaderElement;
  }
  interface HTMLElementEventMap extends LithaEventMap {}
}
