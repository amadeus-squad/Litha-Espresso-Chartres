// Rôle : entrée publique du paquet ; ré-exporte l'API (élément, LithaLoader, types) et
// enregistre <litha-coffee-loader> de façon protégée (aucun accès DOM à l'import, SSR).
// Imports autorisés : view/, loader/, core/ et types/.
// Exigences : F1–F19 (point d'entrée), compatibilité SSR (CLAUDE.md §2).
export {};
