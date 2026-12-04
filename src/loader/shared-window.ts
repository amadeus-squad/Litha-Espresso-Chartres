// Rôle : fenêtre partagée par les wrap() simultanés : compteur d'opérations en cours, état
// final à la dernière opération (erreur si une a échoué, premier échec montré), remplacement
// (raison "replaced"), promesses réglées dès la fin de leur opération ou après la fermeture.
// Imports autorisés : view/, core/, types/ (et les autres fichiers de loader/).
// Exigences : F9, F10, F11.
import type { LithaCloseReason, LithaLoaderOptions } from "../types";

/** Avis envoyés par la fenêtre à son chargement. */
export interface WindowHooks {
  onClose(reason: LithaCloseReason): void;
  /** L'élément a été retiré du DOM par un tiers : aucun événement émis. */
  onDetach(): void;
}

/** Ce que la fenêtre partagée attend de LithaLoader (fourni par LithaLoader.wrap). */
export interface SharedWindow {
  /** Statut de la machine d'états (core/scheduler.ts), "closed" sans élément. */
  status(): string;
  show(): void;
  finish(): void;
  /** État erreur avec le message par défaut ; `error` va dans detail.error et à onError. */
  failWith(error: unknown): void;
  /** Remplacement : nouvelles options et nouveaux avis, puis nouveau chargement sans show-delay. */
  replace(options: LithaLoaderOptions, hooks: WindowHooks): void;
}

export type WindowFactory = (options: LithaLoaderOptions, hooks: WindowHooks) => SharedWindow;

interface Loading {
  win: SharedWindow | null;
  /** Opérations en cours. */
  pending: number;
  failed: boolean;
  firstError: unknown;
  /** litha-close émis (quelle que soit la raison) ou élément retiré du DOM. */
  ended: boolean;
  /** Règlements des promesses waitForClose en attente de la fermeture. */
  waiters: Array<() => void>;
}

// État partagé au niveau module, sans accès au DOM à l'import.
let current: Loading | null = null;

function newLoading(): Loading {
  return { win: null, pending: 0, failed: false, firstError: undefined, ended: false, waiters: [] };
}

function hooksFor(loading: Loading): WindowHooks {
  const end = (): void => {
    if (loading.ended) return;
    loading.ended = true;
    if (current === loading) current = null;
    for (const settle of loading.waiters.splice(0)) settle();
  };
  return { onClose: end, onDetach: end };
}

/** Chargement que rejoint un nouvel appel de wrap() : en cours, remplacé ou nouveau. */
function acquire(options: LithaLoaderOptions, create: WindowFactory): Loading {
  const prev = current;
  const status = prev?.win?.status() ?? "closed";
  if (prev && (status === "pending" || status === "brewing")) return prev; // options ignorées
  const loading = newLoading();
  current = loading;
  if (prev?.win && (status === "ready" || status === "error" || status === "closing")) {
    // Remplacement : même fenêtre, litha-close "replaced" puis nouveau chargement sans show-delay.
    loading.win = prev.win;
    prev.win.replace(options, hooksFor(loading));
  } else {
    loading.win = create(options, hooksFor(loading));
    loading.win.show();
  }
  return loading;
}

/**
 * LithaLoader.wrap() : affiche la fenêtre partagée autour de l'opération et renvoie une
 * promesse réglée avec son propre résultat ou sa propre erreur. Sans DOM (SSR), l'opération
 * est renvoyée telle quelle.
 */
export function wrapShared<T>(operation: PromiseLike<T> | T, options: LithaLoaderOptions, create: WindowFactory): Promise<T> {
  const op = Promise.resolve(operation);
  if (typeof document === "undefined") return op;
  const loading = acquire(options, create);
  loading.pending += 1;
  const waitForClose = options.waitForClose === true;
  return new Promise<T>((resolve, reject) => {
    const done = (ok: boolean, value: unknown): void => {
      if (!loading.ended) {
        if (!ok && !loading.failed) {
          loading.failed = true;
          loading.firstError = value;
        }
        loading.pending -= 1;
        // Dernière opération : état final (erreur si au moins une a échoué, premier échec montré).
        if (loading.pending === 0) {
          if (loading.failed) loading.win?.failWith(loading.firstError);
          else loading.win?.finish();
        }
      }
      const settle = (): void => (ok ? resolve(value as T) : reject(value));
      // Fermeture déjà passée (ou fin avant show-delay, ou élément retiré) : réglée tout de suite.
      if (waitForClose && !loading.ended) loading.waiters.push(settle);
      else settle();
    };
    op.then(
      (value) => done(true, value),
      (error: unknown) => done(false, error),
    );
  });
}
