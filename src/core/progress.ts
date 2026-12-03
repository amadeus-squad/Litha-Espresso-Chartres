// Rôle : progression pure, fonction du temps injecté : bornage 0–100, non-recul par
// chargement, courbe asymptotique 90 × (1 − e^(−t/τ)), passage auto → déterminé sans recul.
// Imports autorisés : aucun (core/ est pur, ni DOM ni timer).
// Exigences : F3, F4, F5, F6.

// Les valeurs (τ, plafond) sont injectées : core/ n'importe rien, pas même constants.ts.

export type ProgressMode = "auto" | "determinate" | "indeterminate";

export interface CurveConfig {
  /** τ de la courbe, en ms. */
  readonly tauMs: number;
  /** Plafond du mode indéterminé, en %. */
  readonly cap: number;
}

export interface ProgressState {
  readonly mode: ProgressMode;
  /** true en mode déterminé, ou en mode auto après le premier setProgress() numérique. */
  readonly determinate: boolean;
  /** Niveau fixé (mode déterminé) ou plancher atteint au passage auto → déterminé. */
  readonly level: number;
  /** Début du chargement (temps injecté, ms). */
  readonly startedAt: number;
  readonly finished: boolean;
}

export interface SetProgressResult {
  readonly state: ProgressState;
  /** La valeur respecte les règles (numérique, non inférieure au niveau). */
  readonly accepted: boolean;
  /** Le niveau affiché a changé. */
  readonly changed: boolean;
  /** Le niveau atteint 100 : l'appelant doit appeler finish(). */
  readonly complete: boolean;
}

const MIN = 0;
const MAX = 100;

/** Courbe indéterminée : cap × (1 − e^(−t/τ)), 0 pour t ≤ 0. */
export function indeterminateLevel(elapsedMs: number, curve: CurveConfig): number {
  if (!(elapsedMs > 0)) return 0;
  return curve.cap * (1 - Math.exp(-elapsedMs / curve.tauMs));
}

/** Nouveau chargement : la progression repart de 0. */
export function startProgress(mode: ProgressMode, now: number): ProgressState {
  return { mode, determinate: mode === "determinate", level: MIN, startedAt: now, finished: false };
}

/** Niveau affiché à l'instant `now`. */
export function displayedLevel(state: ProgressState, now: number, curve: CurveConfig): number {
  if (state.finished) return MAX;
  if (state.determinate) return state.level;
  return Math.max(state.level, indeterminateLevel(now - state.startedAt, curve));
}

/**
 * Applique setProgress(n) :
 * - ignoré après finish(), en mode "indeterminate", ou si la valeur n'est pas un nombre (NaN compris) ;
 * - valeur ramenée dans 0–100 ; une valeur inférieure au niveau affiché est ignorée ;
 * - en mode auto, le premier appel numérique passe en déterminé en figeant le niveau atteint.
 */
export function setProgress(
  state: ProgressState,
  input: unknown,
  now: number,
  curve: CurveConfig,
): SetProgressResult {
  if (state.finished || state.mode === "indeterminate" || typeof input !== "number" || Number.isNaN(input)) {
    return { state, accepted: false, changed: false, complete: false };
  }
  const value = Math.min(MAX, Math.max(MIN, input));
  const current = displayedLevel(state, now, curve);
  const base: ProgressState = state.determinate ? state : { ...state, determinate: true, level: current };
  if (value < current) return { state: base, accepted: false, changed: false, complete: false };
  return {
    state: { ...base, level: value },
    accepted: true,
    changed: value !== current,
    complete: value === MAX,
  };
}

/** finish() : le verre est plein. */
export function finishProgress(state: ProgressState): ProgressState {
  return { ...state, level: MAX, finished: true };
}

/**
 * litha-progress : en mode déterminé, à chaque changement de valeur ; en mode indéterminé ou
 * auto, seulement quand le pourcentage entier affiché (Math.floor) change.
 */
export function shouldEmitProgress(prev: number, next: number, determinate: boolean): boolean {
  return determinate ? next !== prev : Math.floor(next) !== Math.floor(prev);
}

/** Paliers m franchis entre deux niveaux : prev < m ≤ next. */
export function crossedMilestones(prev: number, next: number, milestones: readonly number[]): number[] {
  return milestones.filter((m) => prev < m && m <= next);
}
