// Rôle : machine d'états anti-flash et scène, fonction du temps injecté :
// idle → pending → brewing → ready | error → closing → closed (et cas limites).
// Imports autorisés : aucun (core/ est pur, ni DOM ni timer).
// Exigences : F7, F8, F10, F11, F14.
