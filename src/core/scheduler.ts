// Rôle : machine d'états anti-flash et scène, fonction du temps injecté :
// idle → pending → brewing → ready | error → closing → closed (et cas limites).
// Imports autorisés : aucun (core/ est pur, ni DOM ni timer).
// Exigences : F7, F8, F10, F11, F14.

// Réducteur pur : (état, action, instant) → (nouvel état, événements, prochaine échéance).
// Les durées sont injectées (core/ n'importe rien) ; la vue programme un timer à l'échéance
// et envoie alors { type: "tick" }. Voir docs/architecture.md, « Machine d'états ».

export type LoaderState = "idle" | "pending" | "brewing" | "ready" | "error" | "closing" | "closed";
export type CloseReason = "auto" | "user" | "cancel" | "api" | "replaced" | "early";

export interface SchedulerConfig {
  readonly showDelay: number;
  readonly minDuration: number;
  readonly readyDuration: number;
  readonly autoClose: boolean;
  readonly dismissible: boolean;
  /** Durée du fondu de fermeture (0 avec prefers-reduced-motion). */
  readonly fadeDuration: number;
  /**
   * Sortie instantanée (`exit="instant"`) : finish() ferme tout de suite, sans état prêt ni
   * min-duration ; la fenêtre disparaît dans la même tâche que l'arrivée de la page suivante.
   */
  readonly instant?: boolean;
}

export interface SchedulerState {
  readonly status: LoaderState;
  /** Augmente à chaque nouveau chargement (la vue remet alors la progression à 0). */
  readonly loadId: number;
  /** Instants en ms (temps injecté) ; 0 tant qu'ils n'ont pas de sens pour l'état courant. */
  readonly startedAt: number;
  readonly visibleAt: number;
  readonly finalAt: number;
  readonly closingAt: number;
  /** Raison retenue à l'entrée dans `closing`. */
  readonly closeReason: CloseReason | null;
}

export type SchedulerAction =
  | { readonly type: "show" }
  | { readonly type: "finish" }
  | { readonly type: "fail"; readonly error?: unknown }
  | { readonly type: "close" }
  | { readonly type: "escape" }
  | { readonly type: "closeButton" }
  | { readonly type: "tick" }
  | { readonly type: "disconnect" };

export type SchedulerEvent =
  | { readonly type: "litha-show" }
  | { readonly type: "litha-ready" }
  | { readonly type: "litha-error"; readonly detail: { readonly error: unknown } }
  | { readonly type: "litha-cancel" }
  | { readonly type: "litha-close"; readonly detail: { readonly reason: CloseReason } };

export interface SchedulerResult {
  readonly state: SchedulerState;
  readonly events: readonly SchedulerEvent[];
  /** Prochain instant où envoyer { type: "tick" }, ou null. */
  readonly deadline: number | null;
}

type Step = readonly [SchedulerState, readonly SchedulerEvent[]];

const SHOW: SchedulerEvent = { type: "litha-show" };
const READY: SchedulerEvent = { type: "litha-ready" };
const CANCEL: SchedulerEvent = { type: "litha-cancel" };
const closeEvent = (reason: CloseReason): SchedulerEvent => ({ type: "litha-close", detail: { reason } });
const errorEvent = (error: unknown): SchedulerEvent => ({ type: "litha-error", detail: { error } });

export function initialSchedulerState(): SchedulerState {
  return { status: "idle", loadId: 0, startedAt: 0, visibleAt: 0, finalAt: 0, closingAt: 0, closeReason: null };
}

const isFinal = (s: LoaderState): boolean => s === "ready" || s === "error";

/** Instant de la prochaine transition temporelle, ou null. */
export function nextDeadline(state: SchedulerState, config: SchedulerConfig): number | null {
  switch (state.status) {
    case "pending":
      return state.startedAt + config.showDelay;
    case "ready":
    case "error":
      // ready-duration 0 : pas d'état final affiché, fermeture dès min-duration écoulée,
      // même sans auto-close.
      return config.autoClose || config.readyDuration === 0
        ? Math.max(state.visibleAt + config.minDuration, state.finalAt + config.readyDuration)
        : null;
    case "closing":
      return state.closingAt + config.fadeDuration;
    default:
      return null;
  }
}

function startLoading(state: SchedulerState, now: number, status: "pending" | "brewing"): SchedulerState {
  return {
    status,
    loadId: state.loadId + 1,
    startedAt: now,
    visibleAt: status === "brewing" ? now : 0,
    finalAt: 0,
    closingAt: 0,
    closeReason: null,
  };
}

const toClosing = (state: SchedulerState, now: number, reason: CloseReason): SchedulerState => ({
  ...state,
  status: "closing",
  closingAt: now,
  closeReason: reason,
});

const toClosed = (state: SchedulerState): SchedulerState => ({ ...state, status: "closed", closeReason: null });

/** Une transition temporelle au plus ; tick() la répète tant que des échéances sont passées. */
function tickOnce(state: SchedulerState, now: number, config: SchedulerConfig): Step | null {
  const deadline = nextDeadline(state, config);
  if (deadline === null || now < deadline) return null;
  switch (state.status) {
    case "pending":
      return [{ ...state, status: "brewing", visibleAt: now }, [SHOW]];
    case "ready":
    case "error":
      return [toClosing(state, now, "auto"), []];
    case "closing":
      return [toClosed(state), [closeEvent(state.closeReason ?? "api")]];
    default:
      return null;
  }
}

function tick(state: SchedulerState, now: number, config: SchedulerConfig): Step {
  let current = state;
  const events: SchedulerEvent[] = [];
  for (let i = 0; i < 4; i++) {
    const step = tickOnce(current, now, config);
    if (step === null) break;
    current = step[0];
    events.push(...step[1]);
  }
  return [current, events];
}

/** Entrée dans l'état final ; avec ready-duration 0, la fermeture commence dans le même pas. */
function final(state: SchedulerState, event: SchedulerEvent, now: number, config: SchedulerConfig): Step {
  const [next, events] = tick(state, now, config);
  return [next, [event, ...events]];
}

function transition(state: SchedulerState, action: SchedulerAction, now: number, config: SchedulerConfig): Step {
  const s = state.status;
  const unchanged: Step = [state, []];
  switch (action.type) {
    case "show":
      if (s === "idle" || s === "closed") return [startLoading(state, now, "pending"), []];
      if (isFinal(s) || s === "closing") {
        // Remplacement : fin immédiate du chargement courant (fondu annulé), nouveau sans show-delay.
        return [startLoading(state, now, "brewing"), [closeEvent("replaced"), SHOW]];
      }
      return unchanged;
    case "finish":
      if (s === "pending") return [toClosed(state), [READY, closeEvent("early")]];
      if (s === "brewing" && config.instant) return [toClosed(state), [READY, closeEvent("auto")]];
      if (s === "brewing") return final({ ...state, status: "ready", finalAt: now }, READY, now, config);
      return unchanged;
    case "fail":
      if (s === "pending") return [toClosed(state), [errorEvent(action.error), closeEvent("early")]];
      if (s === "brewing") return final({ ...state, status: "error", finalAt: now }, errorEvent(action.error), now, config);
      return unchanged;
    case "close":
      if (s === "pending") return [toClosed(state), [closeEvent("api")]];
      if (s === "brewing" || isFinal(s)) return [toClosing(state, now, "api"), []];
      return unchanged;
    case "escape":
      if (s === "brewing" && config.dismissible) return [toClosing(state, now, "cancel"), [CANCEL]];
      if (isFinal(s)) return [toClosing(state, now, "user"), []];
      return unchanged;
    case "closeButton":
      return isFinal(s) ? [toClosing(state, now, "user"), []] : unchanged;
    case "tick":
      return tick(state, now, config);
    case "disconnect":
      // Retrait du DOM : aucun événement émis.
      return [toClosed(state), []];
  }
}

/** Applique une action à l'instant `now`. */
export function reduce(
  state: SchedulerState,
  action: SchedulerAction,
  now: number,
  config: SchedulerConfig,
): SchedulerResult {
  const [next, events] = transition(state, action, now, config);
  return { state: next, events, deadline: nextDeadline(next, config) };
}
