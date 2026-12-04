// Rôle : adaptateur Vue 3 fin (point d'entrée séparé « /vue ») : composable useLithaLoader(),
// détruit avec le composant.
// Imports autorisés : vue (peerDependency facultative) et le paquet lui-même.
// Exigences : intégration dans les frameworks (§11), sans dépendance ajoutée au cœur.
import { getCurrentInstance, onBeforeUnmount } from "vue";
import { LithaLoader, type LithaLoaderOptions } from "@brahimelghalawi/litha-coffee-loader";

/**
 * Un LithaLoader lié au composant (à appeler dans setup()) : détruit au démontage.
 * `track(promise)` ou `LithaLoader.wrap(promise)` l'affichent autour d'une requête.
 */
export function useLithaLoader(options: LithaLoaderOptions = {}): LithaLoader {
  const loader = new LithaLoader(options);
  if (getCurrentInstance()) onBeforeUnmount(() => loader.destroy());
  return loader;
}

/** Pour `compilerOptions.isCustomElement` : la balise et son alias sont des éléments personnalisés. */
export const isLithaElement = (tag: string): boolean => tag === "litha-coffee-loader" || tag === "litha-loader";
