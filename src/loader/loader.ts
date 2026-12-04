// Rôle : classe LithaLoader : options en camelCase, theme → variables --litha-*, callbacks
// (en plus des événements DOM) ; crée, pilote et retire le <litha-coffee-loader> qu'elle crée.
// Statique wrap() : fenêtre partagée (shared-window.ts).
// Imports autorisés : view/, core/, types/ (et les autres fichiers de loader/).
// Exigences : F9, F12, F13, F15–F18.
import { EVENTS, TAG_NAME } from "../core/constants";
import type { LithaCloseReason, LithaLoaderOptions } from "../types";
import { INTERNAL, type LithaCoffeeLoaderElement } from "../view/element";
import { wrapShared, type WindowHooks } from "./shared-window";

/** Options recopiées en attributs (valeur absente : attribut retiré, donc valeur par défaut). */
const ATTRIBUTES = [
  ["mode", "mode"],
  ["showDelay", "show-delay"],
  ["minDuration", "min-duration"],
  ["readyDuration", "ready-duration"],
  ["lang", "lang"],
  ["drink", "drink"],
  ["volume", "volume"],
  ["exit", "exit"],
  ["size", "size"],
  ["backdrop", "backdrop"],
] as const;
const FLAGS = [
  ["autoClose", "auto-close"],
  ["dismissible", "dismissible"],
  ["sound", "sound"],
  ["rotateMessages", "rotate-messages"],
] as const;

function applyOptions(el: LithaCoffeeLoaderElement, options: LithaLoaderOptions): void {
  for (const [key, attr] of ATTRIBUTES) {
    const value = options[key];
    if (value === undefined || value === null) el.removeAttribute(attr);
    else el.setAttribute(attr, String(value));
  }
  for (const [key, attr] of FLAGS) el.toggleAttribute(attr, options[key] === true);
  el.theme = options.theme ?? {};
  el.texts = options.texts ?? {};
  el.messages = options.messages ? [...options.messages] : [];
  el.defaultMessages = options.defaultMessages !== false;
}

/**
 * Crée et pilote un `<litha-coffee-loader>`. Rien ne touche au DOM à la construction : l'élément
 * est créé et ajouté à `document.body` au premier `show()`, puis retiré après `litha-close`
 * (sauf `"replaced"` : le nouveau chargement réutilise la même fenêtre).
 */
export class LithaLoader {
  /**
   * Affiche le loader autour d'une opération asynchrone ; la promesse renvoyée se règle avec
   * le résultat ou l'erreur de l'opération, dès sa fin (ou après la fermeture avec
   * `waitForClose: true`). Les `wrap()` simultanés partagent une seule fenêtre.
   */
  static wrap<T>(operation: PromiseLike<T> | T, options: LithaLoaderOptions = {}): Promise<T> {
    return wrapShared(operation, options, (first, hooks) => {
      const loader = new LithaLoader(first);
      loader.#hooks = hooks;
      return {
        status: () => loader.#el?.[INTERNAL].status() ?? "closed",
        show: () => loader.show(),
        finish: () => loader.finish(),
        failWith: (error) => loader.#el?.[INTERNAL].failWith(error),
        replace: (next, nextHooks) => loader.#replace(next, nextHooks),
      };
    });
  }

  /** Alias de wrap(). */
  static track<T>(operation: PromiseLike<T> | T, options: LithaLoaderOptions = {}): Promise<T> {
    return LithaLoader.wrap(operation, options);
  }

  #options: LithaLoaderOptions;
  #el: LithaCoffeeLoaderElement | null = null;
  /** Avis de la fenêtre partagée (wrap) ; null pour un LithaLoader créé par l'utilisateur. */
  #hooks: WindowHooks | null = null;
  /** Options et avis du chargement qui remplace le courant, pris en compte à son litha-close "replaced". */
  #next: [LithaLoaderOptions, WindowHooks] | null = null;

  constructor(options: LithaLoaderOptions = {}) {
    this.#options = { ...options };
  }

  show(): void {
    this.#element()?.show();
  }

  setProgress(value: number): void {
    this.#el?.setProgress(value);
  }

  finish(): void {
    this.#el?.finish();
  }

  /** Alias de finish(). */
  done(): void {
    this.finish();
  }

  fail(message?: string): void {
    this.#el?.fail(message);
  }

  close(): void {
    this.#el?.close();
  }

  /** Alias de close(). */
  hide(): void {
    this.close();
  }

  /**
   * Affiche CE loader autour d'une opération (sans fenêtre partagée) : show(), puis finish() ou
   * fail() à son règlement. Renvoie le résultat ou l'erreur de l'opération, dès sa fin.
   */
  track<T>(operation: PromiseLike<T> | T): Promise<T> {
    this.show();
    const op = Promise.resolve(operation);
    op.then(
      () => this.finish(),
      (error: unknown) => {
        const el = this.#el;
        if (el) el[INTERNAL].failWith(error);
      },
    );
    return op;
  }

  /** Retire l'élément et tous les listeners ajoutés, sans événement. Un show() ultérieur en recrée un. */
  destroy(): void {
    this.#detach();
  }

  /** L'élément, créé à la demande (navigateur seulement). */
  #element(): LithaCoffeeLoaderElement | null {
    if (this.#el) return this.#el;
    if (typeof document === "undefined") return null;
    const el = document.createElement(TAG_NAME) as LithaCoffeeLoaderElement;
    this.#el = el;
    applyOptions(el, this.#options);
    for (const type of Object.values(EVENTS)) el.addEventListener(type, this.#onEvent);
    el[INTERNAL].onDetach = () => {
      // Retrait par un tiers : aucun événement ; le prochain show() crée un nouvel élément.
      if (this.#el !== el) return;
      this.#release(el);
      this.#hooks?.onDetach();
    };
    (document.body ?? document.documentElement).append(el);
    return el;
  }

  #release(el: LithaCoffeeLoaderElement): void {
    this.#el = null;
    el[INTERNAL].onDetach = null;
    for (const type of Object.values(EVENTS)) el.removeEventListener(type, this.#onEvent);
  }

  #detach(): void {
    const el = this.#el;
    if (!el) return;
    this.#release(el);
    el.remove();
  }

  #replace(options: LithaLoaderOptions, hooks: WindowHooks): void {
    const el = this.#el;
    if (!el) return;
    this.#next = [{ ...options }, hooks];
    applyOptions(el, options);
    el.show();
    this.#next = null;
  }

  /** Relaie les événements de l'élément vers les callbacks (en plus des événements DOM). */
  readonly #onEvent = (event: Event): void => {
    const detail = (event as CustomEvent<{ error?: unknown; reason?: LithaCloseReason } | null>).detail;
    const options = this.#options;
    switch (event.type) {
      case EVENTS.show:
        options.onShow?.();
        return;
      case EVENTS.ready:
        options.onReady?.();
        return;
      case EVENTS.error:
        options.onError?.(detail?.error);
        return;
      case EVENTS.cancel:
        options.onCancel?.();
        return;
      case EVENTS.close: {
        const reason = detail?.reason ?? "api";
        const hooks = this.#hooks;
        if (reason !== "replaced") this.#detach();
        else if (this.#next) [this.#options, this.#hooks] = this.#next;
        options.onClose?.(reason);
        hooks?.onClose(reason);
        return;
      }
      default:
        return;
    }
  };
}
