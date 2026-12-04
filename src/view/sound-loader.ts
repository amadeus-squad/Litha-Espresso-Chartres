// Rôle : chargement à la demande du module du son (F18). En ESM, bloc séparé
// dist/litha-sound.js ; le build IIFE remplace ce fichier par sound-loader.iife.ts.
// Imports autorisés : view/sound (import dynamique).
// Exigences : F18 (son désactivé par défaut, jamais chargé sans l'attribut `sound`).

/** Module du son, chargé seulement quand un chargement avec `sound` s'affiche. */
export const loadSound = (): Promise<typeof import("./sound")> => import("./sound");
