// Rôle : build IIFE seulement (vite.iife.config.ts remplace sound-loader.ts par ce fichier) :
// le module du son est chargé à la demande depuis litha-sound.js, à côté du script IIFE, comme
// en ESM. Le build IIFE ne contient donc pas le son.
// Imports autorisés : aucun (types de view/sound seulement).
// Exigences : F18, budget gzip.

// document.currentScript n'existe que pendant l'exécution du script : l'URL est lue à ce moment.
const script = typeof document === "undefined" ? null : (document.currentScript as HTMLScriptElement | null);
const url = script?.src ? new URL("litha-sound.js", script.src).href : "";

/** Module du son ; sans URL de script connue, le loader reste silencieux (l'appelant ignore l'échec). */
export const loadSound = (): Promise<typeof import("./sound")> =>
  url ? import(/* @vite-ignore */ url) : Promise.reject(new Error("litha-sound.js introuvable"));
