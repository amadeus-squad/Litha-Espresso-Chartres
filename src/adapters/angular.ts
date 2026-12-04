// Rôle : adaptateur Angular fin (point d'entrée séparé « /angular ») : injectLithaLoader(),
// un LithaLoader détruit avec le composant (DestroyRef). Sans décorateur, donc sans
// compilation Angular du paquet ; la balise s'utilise avec CUSTOM_ELEMENTS_SCHEMA.
// Imports autorisés : @angular/core (peerDependency facultative) et le paquet lui-même.
// Exigences : intégration dans les frameworks (§11), sans dépendance ajoutée au cœur.
import { DestroyRef, inject } from "@angular/core";
import { LithaLoader, type LithaLoaderOptions } from "@brahimelghalawi/litha-coffee-loader";

/**
 * Un LithaLoader lié au composant ou au service courant (contexte d'injection : initialiseur
 * de champ ou constructeur), détruit avec lui.
 */
export function injectLithaLoader(options: LithaLoaderOptions = {}): LithaLoader {
  const loader = new LithaLoader(options);
  inject(DestroyRef).onDestroy(() => loader.destroy());
  return loader;
}
