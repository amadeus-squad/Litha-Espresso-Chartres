// Rôle : classe LithaCoffeeLoaderElement : Shadow DOM, <dialog> ouvert avec showModal(),
// attributs, méthodes, événements DOM ; seule couche qui crée timers et rAF, tous nettoyés.
// Imports autorisés : core/, a11y/, types/ (et les autres fichiers de view/).
// Exigences : F1, F3–F8, F10–F15, F18.
import { setProgressAria } from "../a11y/aria";
import { announce, crossedMilestone } from "../a11y/live-region";
import { watchReducedMotion } from "../a11y/motion";
import { BACKDROPS, DEFAULTS, EXITS, FADE_MS, INDETERMINATE_CAP, MILESTONES, ROTATE_MS, SIZES, SOUND_FADE_MS, TAU_MS } from "../core/constants";
import { getDrink } from "../core/drinks";
import { fillingText, getCatalog, lcdMessage, lcdShort, percentText, ROTATING_MESSAGES, type MessageCatalog } from "../core/messages";
import {
  displayedLevel,
  finishProgress,
  setProgress as applyProgress,
  shouldEmitProgress,
  startProgress,
  type CurveConfig,
  type ProgressState,
} from "../core/progress";
import {
  initialSchedulerState,
  nextDeadline,
  reduce,
  type SchedulerAction,
  type SchedulerConfig,
  type SchedulerState,
} from "../core/scheduler";
import type { LithaBackdrop, LithaDrink, LithaExit, LithaLang, LithaMode, LithaSize, LithaTexts, LithaTheme } from "../types";
import { drinkLayersSvg, levelOffsets } from "./machine";
// Le son est un module chargé à la demande (import dynamique), seulement si `sound` est présent.
import type { LoaderSound } from "./sound";
import { STYLES } from "./styles";
import { createTemplate } from "./template";
import { loadSound } from "./sound-loader";

const CURVE: CurveConfig = { tauMs: TAU_MS, cap: INDETERMINATE_CAP };
/** Montée du café jusqu'à 100 % avant l'état prêt (et transitions du mode déterminé). */
const FILL_MS = 300;
const FILL_MS_REDUCED = 100;
/** Écran LCD : pourcentage d'abord, puis un seul défilement du message (unités SVG par seconde). */
const LCD_PERCENT_MS = 1000;
const LCD_SPEED = 80;
/** Le message part du bord droit de l'écran et le quitte entièrement à gauche (largeur 66 + marge). */
const LCD_GAP = 72;
/** prefers-reduced-motion : alternance pourcentage / message court, sans défilement. */
const LCD_ALTERNATE_MS = 3000;

/** HTMLElement n'existe pas côté serveur : la classe doit pouvoir être évaluée sans DOM. */
const BaseElement = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;

const toCssVar = (key: string): string => `--litha-${key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`;

type Timer = ReturnType<typeof setTimeout> | undefined;

/**
 * Accès réservé à loader/ (le symbole n'est pas exporté par le paquet) : statut de la machine
 * d'états, échec avec une raison quelconque (wrap() affiche le message par défaut et transmet
 * la raison dans detail.error) et avis de retrait du DOM (aucun événement DOM n'est émis).
 */
export const INTERNAL: unique symbol = Symbol("litha-internal");

export interface LoaderLink {
  status(): string;
  failWith(error: unknown): void;
  onDetach: (() => void) | null;
}

export class LithaCoffeeLoaderElement extends BaseElement {
  static get observedAttributes(): string[] {
    return [
      "progress",
      "mode",
      "open",
      "show-delay",
      "min-duration",
      "ready-duration",
      "auto-close",
      "dismissible",
      "lang",
      "drink",
      "sound",
      "exit",
      "rotate-messages",
    ];
  }

  readonly #root: ShadowRoot;
  readonly #dialog: HTMLDialogElement;
  readonly #scene: HTMLElement;
  readonly #svg: SVGSVGElement;
  readonly #drinkGroup: SVGGElement;
  readonly #pile: SVGGElement;
  readonly #water: SVGGElement;
  readonly #layersEl: SVGGElement;
  readonly #pctEl: SVGTextElement;
  readonly #msgEl: SVGTextElement;
  readonly #brandEl: SVGTextElement;
  readonly #titleEl: HTMLElement;
  readonly #descEl: HTMLElement;
  readonly #loadingEl: HTMLElement;
  readonly #readyEl: HTMLElement;
  readonly #subtitleEl: HTMLElement;
  readonly #errorEl: HTMLElement;
  readonly #button: HTMLButtonElement;
  readonly #liveEl: HTMLElement;
  readonly #pcEl: HTMLElement;

  /** Voir INTERNAL. */
  readonly [INTERNAL]: LoaderLink = {
    status: () => this.#state.status,
    failWith: (error) => {
      this.#errorText = null;
      this.#dispatch({ type: "fail", error });
    },
    onDetach: null,
  };

  #state: SchedulerState = initialSchedulerState();
  #progressState: ProgressState = startProgress("determinate", 0);
  #lastLevel = 0;
  /** Dernier palier annoncé (25, 50, 75) dans ce chargement. */
  #milestone = 0;
  #message: string | null = null;
  /** Contenu de l'écran LCD pendant le chargement. */
  #lcdMode: "pct" | "msg" | "short" = "pct";
  #lcdAnim: Animation | null = null;
  #errorText: string | null = null;
  #customMessages: string[] = [];
  #useDefaultMessages = true;
  #themeValue: LithaTheme = {};
  #textsValue: LithaTexts = {};
  #reduced = false;
  #rotateTimer: Timer;
  #rotateIndex = 0;
  /** Sons du chargement affiché (F18) : créés à l'affichage si `sound`, fermés au nettoyage. */
  #sound: LoaderSound | null = null;

  #deadlineTimer: Timer;
  #lcdTimer: Timer;
  #readyTimer: Timer;
  #raf = 0;
  #stopMotion: (() => void) | null = null;
  #reflecting = false;
  #busy = false;
  readonly #queue: SchedulerAction[] = [];

  constructor() {
    super();
    this.#root = this.attachShadow({ mode: "open" });
    const drink = drinkLayersSvg(getDrink(this.getAttribute("drink")));
    this.#root.innerHTML = `<style>${STYLES}</style>${createTemplate(drink)}`;
    const $ = <T extends Element>(selector: string): T => this.#root.querySelector(selector) as T;
    this.#dialog = $("dialog");
    this.#scene = $(".scene");
    this.#svg = $(".machine");
    this.#drinkGroup = $(".drink");
    this.#pile = $(".pile");
    this.#water = $(".water");
    this.#layersEl = $(".layers");
    this.#pctEl = $(".pct");
    this.#msgEl = $(".msg");
    this.#brandEl = $(".brand");
    this.#titleEl = $("#litha-title");
    this.#descEl = $("#litha-desc");
    this.#loadingEl = $(".lt");
    this.#readyEl = $(".rt");
    this.#subtitleEl = $(".rs");
    this.#errorEl = $(".err");
    this.#button = $(".close");
    this.#liveEl = $(".live");
    this.#pcEl = $(".pc");
  }

  // ---------------------------------------------------------------- propriétés

  get mode(): LithaMode {
    const v = this.getAttribute("mode");
    return v === "determinate" || v === "indeterminate" ? v : "auto";
  }
  set mode(value: LithaMode) {
    this.setAttribute("mode", String(value));
  }

  // Accesseurs générés après la classe (NUMBER_PROPS, FLAG_PROPS) : déclarations de type seules.
  /** Attribut `show-delay` (ms, défaut 300). */
  declare showDelay: number;
  /** Attribut `min-duration` (ms, défaut 1000). */
  declare minDuration: number;
  /** Attribut `ready-duration` (ms, défaut 1600). */
  declare readyDuration: number;
  /** Attribut `auto-close`. */
  declare autoClose: boolean;
  /** Attribut `dismissible`. */
  declare dismissible: boolean;
  /** Attribut `sound` (F18) : sons Web Audio, pris en compte au prochain affichage. */
  declare sound: boolean;
  /** Attribut `volume` du son, 0–1 (défaut 0,5). */
  declare volume: number;
  /** Attribut `rotate-messages` : messages humoristiques toutes les 2 s sous la machine. */
  declare rotateMessages: boolean;
  /** Attribut `exit` : `"ready"` (défaut, état prêt animé) ou `"instant"` (disparition immédiate). */
  declare exit: LithaExit;
  /** Attribut `size` : `"sm"`, `"md"` (défaut) ou `"lg"` ; la variable `--litha-size` l'emporte. */
  declare size: LithaSize;
  /** Attribut `backdrop` : `"none"` (défaut), `"dim"` ou `"blur"`. */
  declare backdrop: LithaBackdrop;
  /** Reflète la visibilité ; l'ajouter appelle show(), le retirer appelle close(). */
  declare open: boolean;

  get drink(): LithaDrink {
    return getDrink(this.getAttribute("drink")).name;
  }
  set drink(value: LithaDrink) {
    this.setAttribute("drink", String(value));
  }

  /** Niveau affiché (lecture) ; l'écriture équivaut à setProgress(n). */
  get progress(): number {
    const s = this.#state.status;
    return s === "pending" || s === "brewing" ? displayedLevel(this.#progressState, this.#now(), CURVE) : this.#lastLevel;
  }
  set progress(value: number) {
    this.setProgress(value);
  }

  get messages(): string[] {
    return [...this.#customMessages];
  }
  set messages(value: string[]) {
    this.#customMessages = Array.isArray(value) ? value.filter((m): m is string => typeof m === "string") : [];
    this.#refreshMessage();
  }

  get defaultMessages(): boolean {
    return this.#useDefaultMessages;
  }
  set defaultMessages(value: boolean) {
    this.#useDefaultMessages = value !== false;
    this.#refreshMessage();
  }

  get theme(): LithaTheme {
    return { ...this.#themeValue };
  }
  set theme(value: LithaTheme) {
    for (const key of Object.keys(this.#themeValue)) this.style.removeProperty(toCssVar(key));
    this.#themeValue = value !== null && typeof value === "object" ? { ...value } : {};
    for (const [key, v] of Object.entries(this.#themeValue)) {
      if (typeof v === "string") this.style.setProperty(toCssVar(key), v);
    }
  }

  /** Textes remplaçables ; les autres suivent `lang`. */
  get texts(): LithaTexts {
    return { ...this.#textsValue };
  }
  set texts(value: LithaTexts) {
    this.#textsValue = value !== null && typeof value === "object" ? { ...value } : {};
    this.#applyTexts();
  }

  // ---------------------------------------------------------------- méthodes

  show(): void {
    this.#dispatch({ type: "show" });
  }

  setProgress(value: number): void {
    const s = this.#state.status;
    if (s !== "pending" && s !== "brewing") return;
    const now = this.#now();
    const result = applyProgress(this.#progressState, value, now, CURVE);
    this.#progressState = result.state;
    if (result.state.determinate) this.#stopRaf();
    if (result.changed) this.#applyLevel(displayedLevel(result.state, now, CURVE), true);
    if (result.complete) this.finish();
  }

  finish(): void {
    this.#dispatch({ type: "finish" });
  }

  /** Alias de finish(). */
  done(): void {
    this.finish();
  }

  fail(message?: string): void {
    this.#errorText = typeof message === "string" && message.trim() !== "" ? message : null;
    this.#dispatch({ type: "fail", error: message });
  }

  close(): void {
    this.#dispatch({ type: "close" });
  }

  /** Alias de close(). */
  hide(): void {
    this.close();
  }

  // ---------------------------------------------------------------- cycle de vie

  connectedCallback(): void {
    this.#dialog.addEventListener("cancel", this.#onCancel);
    this.#dialog.addEventListener("close", this.#onDialogClose);
    this.#button.addEventListener("click", this.#onCloseButton);
    document.addEventListener("visibilitychange", this.#onVisibility);
    this.#stopMotion?.();
    this.#stopMotion = watchReducedMotion((reduced) => {
      this.#reduced = reduced;
      this.#applyMotion();
    });
    this.#applyTexts();
    const s = this.#state.status;
    if ((s === "brewing" || s === "ready" || s === "error") && !this.#dialog.open) this.#dialog.showModal();
    else if (this.hasAttribute("open") && (s === "idle" || s === "closed")) this.show();
  }

  disconnectedCallback(): void {
    this.#dialog.removeEventListener("cancel", this.#onCancel);
    this.#dialog.removeEventListener("close", this.#onDialogClose);
    this.#button.removeEventListener("click", this.#onCloseButton);
    document.removeEventListener("visibilitychange", this.#onVisibility);
    this.#stopMotion?.();
    this.#stopMotion = null;
    // Retrait du DOM : nettoyage complet, aucun événement émis.
    this.#state = reduce(this.#state, { type: "disconnect" }, this.#now(), this.#config()).state;
    this.#queue.length = 0;
    this.#stopAll();
    if (this.#dialog.open) this.#dialog.close();
    this.#dialog.dataset.state = "closed";
    this.#button.hidden = true;
    this.#reflectOpen(false);
    this[INTERNAL].onDetach?.();
  }

  attributeChangedCallback(name: string, oldValue: string | null, value: string | null): void {
    switch (name) {
      case "open":
        if (this.#reflecting || oldValue === value) return;
        if (value !== null) this.show();
        else this.close();
        return;
      case "progress":
        if (value !== null && value.trim() !== "") this.setProgress(Number(value));
        return;
      case "lang":
      case "rotate-messages":
        this.#applyTexts();
        this.#setAria(this.#lastLevel);
        return;
      case "drink":
        this.#layersEl.innerHTML = drinkLayersSvg(getDrink(value));
        return;
      case "auto-close":
      case "dismissible":
      case "show-delay":
      case "min-duration":
      case "ready-duration":
        this.#schedule(nextDeadline(this.#state, this.#config()), this.#now());
        return;
      default:
        return;
    }
  }

  // ---------------------------------------------------------------- moteur

  #now(): number {
    return performance.now();
  }

  #currentLang(): LithaLang {
    return this.getAttribute("lang") === "en" ? "en" : "fr";
  }

  #config(): SchedulerConfig {
    return {
      showDelay: this.showDelay,
      minDuration: this.minDuration,
      readyDuration: this.readyDuration,
      autoClose: this.autoClose,
      dismissible: this.dismissible,
      fadeDuration: this.#reduced ? 0 : FADE_MS,
      instant: this.exit === "instant",
    };
  }

  /** Les actions déclenchées pendant l'émission d'événements sont mises en file. */
  #dispatch(action: SchedulerAction): void {
    if (this.#busy) {
      this.#queue.push(action);
      return;
    }
    this.#busy = true;
    try {
      let next: SchedulerAction | undefined = action;
      while (next !== undefined) {
        this.#step(next);
        next = this.#queue.shift();
      }
    } finally {
      this.#busy = false;
    }
  }

  #step(action: SchedulerAction): void {
    const now = this.#now();
    const prev = this.#state;
    const result = reduce(prev, action, now, this.#config());
    this.#state = result.state;
    this.#schedule(result.deadline, now);
    const newLoading = result.state.loadId !== prev.loadId;
    if (newLoading) this.#startLoading(now);
    if (newLoading || result.state.status !== prev.status) this.#render();
    for (const e of result.events) this.#emit(e.type, "detail" in e ? e.detail : null);
  }

  #schedule(deadline: number | null, now: number): void {
    clearTimeout(this.#deadlineTimer);
    this.#deadlineTimer = undefined;
    if (deadline === null) return;
    this.#deadlineTimer = setTimeout(() => {
      this.#deadlineTimer = undefined;
      this.#dispatch({ type: "tick" });
    }, Math.max(0, deadline - now));
  }

  #startLoading(now: number): void {
    this.#progressState = startProgress(this.mode, now);
    this.#lastLevel = 0;
    this.#errorText = null;
    this.#refreshMessage();
    delete this.#dialog.dataset.final;
    this.#svg.classList.remove("smooth");
    this.#setLevelTransforms(0);
    this.#milestone = 0;
    this.#togglePct();
    this.#rotateIndex = 0;
    this.#loadingEl.textContent = this.#catalog().loading;
    this.#liveEl.textContent = "";
    // Remplacement : les sons du chargement précédent s'arrêtent.
    this.#closeSound();
    this.#setAria(0);
  }

  #render(): void {
    clearTimeout(this.#readyTimer);
    this.#readyTimer = undefined;
    const d = this.#dialog;
    const c = this.#catalog();
    switch (this.#state.status) {
      case "pending":
        d.dataset.state = "pending";
        return;
      case "brewing":
        d.dataset.state = "brewing";
        this.#button.hidden = true;
        if (!d.open && this.isConnected) d.showModal();
        this.#reflectOpen(true);
        this.#startLcd();
        if (!this.#progressState.determinate) this.#startRaf();
        this.#startRotation();
        if (this.sound) this.#loadSound();
        return;
      case "ready":
        // Le café monte en douceur jusqu'à 100 % (le filet se détache), puis l'état prêt.
        this.#stopRaf();
        this.#stopLcd();
        this.#stopRotation();
        d.dataset.state = "finishing";
        this.#progressState = finishProgress(this.#progressState);
        this.#applyLevel(100, true);
        this.#sound?.ready((this.#reduced ? FILL_MS_REDUCED : FILL_MS) / 1000);
        this.#readyTimer = setTimeout(() => {
          this.#readyTimer = undefined;
          d.dataset.state = "ready";
          d.dataset.final = "ready";
          this.#pctEl.textContent = c.lcdReady;
          announce(this.#liveEl, c.readyAnnouncement);
          this.#showCloseButton();
        }, this.#reduced ? FILL_MS_REDUCED : FILL_MS);
        return;
      case "error":
        this.#stopRaf();
        this.#stopLcd();
        this.#stopRotation();
        d.dataset.state = "error";
        d.dataset.final = "error";
        this.#errorEl.textContent = this.#errorText ?? c.error;
        this.#pctEl.textContent = c.lcdError;
        announce(this.#liveEl, this.#errorEl.textContent);
        this.#sound?.error();
        this.#showCloseButton();
        return;
      case "closing":
        this.#stopRaf();
        this.#stopLcd();
        this.#stopRotation();
        d.dataset.state = "closing";
        this.#sound?.fade();
        return;
      default:
        this.#stopAll();
        if (d.open) d.close();
        d.dataset.state = "closed";
        delete d.dataset.final;
        this.#button.hidden = true;
        this.#reflectOpen(false);
        return;
    }
  }

  #showCloseButton(): void {
    if (this.autoClose) return;
    this.#button.hidden = false;
    this.#button.focus();
  }

  #setLevelTransforms(level: number): void {
    const o = levelOffsets(level);
    this.#drinkGroup.style.transform = `translateY(${o.drink}px)`;
    this.#pile.style.transform = `translateY(${o.pile}px)`;
    this.#water.style.transform = `translateY(${o.water}px)`;
  }

  #applyLevel(level: number, smooth: boolean): void {
    const prev = this.#lastLevel;
    this.#lastLevel = level;
    this.#svg.classList.toggle("smooth", smooth);
    this.#setLevelTransforms(level);
    const { determinate, finished } = this.#progressState;
    const exact = determinate || finished;
    this.#setAria(level);
    this.#togglePct();
    // Paliers 25 / 50 / 75 % en mode déterminé seulement, une fois chacun ; l'état prêt a sa propre annonce.
    const m = determinate && !finished && level < 100 ? crossedMilestone(MILESTONES, this.#milestone, level) : 0;
    if (m > 0) {
      this.#milestone = m;
      announce(this.#liveEl, fillingText(this.#currentLang(), m));
    }
    if (Math.floor(prev) !== Math.floor(level)) this.#showPercent();
    if (shouldEmitProgress(prev, level, exact)) {
      this.#emit("litha-progress", { progress: exact ? level : Math.floor(level) });
    }
  }

  /** aria-valuenow et aria-valuetext (« Remplissage : 60 % ») en mode déterminé uniquement. */
  #setAria(level: number): void {
    const determinate = this.#progressState.determinate;
    setProgressAria(this.#scene, determinate, level, determinate ? fillingText(this.#currentLang(), level) : "");
  }

  readonly #frame = (): void => {
    this.#raf = 0;
    if (this.#state.status !== "brewing" || this.#progressState.determinate) return;
    this.#applyLevel(displayedLevel(this.#progressState, this.#now(), CURVE), false);
    this.#raf = requestAnimationFrame(this.#frame);
  };

  #startRaf(): void {
    if (this.#raf === 0 && typeof requestAnimationFrame === "function") this.#raf = requestAnimationFrame(this.#frame);
  }

  #stopRaf(): void {
    if (this.#raf !== 0) cancelAnimationFrame(this.#raf);
    this.#raf = 0;
  }

  // ---------------------------------------------------------------- écran LCD

  /** Pourcentage entier aligné à droite comme un afficheur (« ␣␣0% » … « 100% »), si l'écran l'affiche. */
  #showPercent(): void {
    this.#pcEl.textContent = percentText(this.#currentLang(), this.#lastLevel);
    if (this.#lcdMode === "pct") this.#pctEl.textContent = `${String(Math.floor(this.#lastLevel)).padStart(3, "\u00A0")}%`;
  }

  /** Pourcentage 1 s, puis un seul défilement du message, puis le pourcentage jusqu'à READY. */
  #startLcd(): void {
    this.#stopLcd();
    this.#showPercent();
    if (this.#message !== null) this.#lcdTimer = setTimeout(() => this.#lcdStep(), LCD_PERCENT_MS);
  }

  #lcdStep(): void {
    this.#lcdTimer = undefined;
    const message = this.#message;
    if (this.#state.status !== "brewing" || message === null) return;
    if (this.#reduced) {
      // Sans mouvement : alternance du pourcentage et d'un message court, statique.
      this.#lcdMode = this.#lcdMode === "short" ? "pct" : "short";
      if (this.#lcdMode === "short") this.#pctEl.textContent = lcdShort(this.#currentLang(), message);
      else this.#showPercent();
      this.#lcdTimer = setTimeout(() => this.#lcdStep(), LCD_ALTERNATE_MS);
      return;
    }
    const msg = this.#msgEl;
    msg.textContent = message;
    let width = 0;
    try {
      width = msg.getComputedTextLength();
    } catch {
      width = 0;
    }
    const distance = (width > 0 ? width : message.length * 6.6) + LCD_GAP;
    const duration = (distance / LCD_SPEED) * 1000;
    this.#lcdMode = "msg";
    this.#dialog.dataset.lcd = "msg";
    if (typeof msg.animate === "function") {
      this.#lcdAnim = msg.animate([{ transform: "translateX(0)" }, { transform: `translateX(${-distance}px)` }], {
        duration,
        easing: "linear",
      });
      // Annuler l'animation rejette `finished` : rejet attendu, sans conséquence.
      this.#lcdAnim.finished?.catch(() => {});
    }
    this.#lcdTimer = setTimeout(() => {
      this.#lcdTimer = undefined;
      this.#endScroll();
    }, duration);
  }

  #endScroll(): void {
    this.#lcdAnim?.cancel();
    this.#lcdAnim = null;
    delete this.#dialog.dataset.lcd;
    this.#lcdMode = "pct";
    this.#showPercent();
  }

  #stopLcd(): void {
    clearTimeout(this.#lcdTimer);
    this.#lcdTimer = undefined;
    this.#endScroll();
  }

  /** Message unique : le premier message personnalisé, sinon le message par défaut. */
  #refreshMessage(): void {
    this.#message = lcdMessage(this.#currentLang(), this.#customMessages, this.#useDefaultMessages);
    this.#descEl.textContent = this.#message ?? "";
  }

  #stopAll(): void {
    clearTimeout(this.#deadlineTimer);
    clearTimeout(this.#readyTimer);
    this.#deadlineTimer = undefined;
    this.#readyTimer = undefined;
    this.#stopLcd();
    this.#stopRaf();
    this.#stopRotation();
    this.#closeSound();
  }

  /**
   * Charge le module du son (bloc séparé en ESM) et démarre les sons de CE chargement, s'il est
   * toujours en cours ; l'affichage n'attend jamais le son.
   */
  #loadSound(): void {
    const loadId = this.#state.loadId;
    loadSound()
      .then(({ createSound }) => {
        if (this.#sound || this.#state.loadId !== loadId || this.#state.status !== "brewing") return;
        this.#sound = createSound(this.volume);
        this.#sound?.start(this.#reduced);
      })
      .catch(() => {});
  }

  /** Le son s'arrête au moment où la fenêtre disparaît (fondu ≤ 80 ms). */
  #closeSound(): void {
    this.#sound?.close(SOUND_FADE_MS);
    this.#sound = null;
  }

  // ---------------------------------------------------------------- messages en rotation

  #rotating(): readonly string[] {
    const custom = this.#textsValue.rotating;
    return custom && custom.length > 0 ? custom : ROTATING_MESSAGES[this.#currentLang()];
  }

  #startRotation(): void {
    this.#stopRotation();
    if (!this.rotateMessages || this.#reduced) return; // mouvements réduits : pas de rotation
    this.#rotateTimer = setTimeout(() => {
      const list = this.#rotating();
      this.#loadingEl.textContent = list[this.#rotateIndex++ % list.length] ?? "";
      this.#startRotation();
    }, ROTATE_MS);
  }

  #stopRotation(): void {
    clearTimeout(this.#rotateTimer);
    this.#rotateTimer = undefined;
  }

  /** Catalogue de la langue, avec les textes remplacés par `texts`. */
  #catalog(): MessageCatalog {
    const base = getCatalog(this.#currentLang());
    const t = this.#textsValue;
    const pick = (v: unknown, d: string): string => (typeof v === "string" && v !== "" ? v : d);
    return {
      ...base,
      title: pick(t.title, base.title),
      loading: pick(t.loading, base.loading),
      ready: pick(t.ready, base.ready),
      readySubtitle: pick(t.readySubtitle, base.readySubtitle),
      error: pick(t.error, base.error),
      close: pick(t.close, base.close),
    };
  }

  #applyTexts(): void {
    const lang = this.#currentLang();
    const c = this.#catalog();
    this.#dialog.setAttribute("lang", lang);
    this.#titleEl.textContent = c.title;
    this.#brandEl.textContent = c.brand;
    this.#loadingEl.textContent = c.loading;
    this.#readyEl.textContent = c.ready;
    this.#subtitleEl.textContent = c.readySubtitle;
    this.#errorEl.textContent = this.#errorText ?? c.error;
    this.#button.textContent = c.close;
    const final = this.#dialog.dataset.final;
    if (final === "ready") this.#pctEl.textContent = c.lcdReady;
    else if (final === "error") this.#pctEl.textContent = c.lcdError;
    this.#refreshMessage();
  }

  /** Pourcentage en texte sous la machine : mode déterminé, ou mouvements réduits. */
  #togglePct(): void {
    this.#dialog.toggleAttribute("data-pct", this.#progressState.determinate || this.#reduced);
  }

  #applyMotion(): void {
    this.#togglePct();
    this.#dialog.style.setProperty("--_fade-ms", `${this.#reduced ? 0 : FADE_MS}ms`);
    this.#dialog.style.setProperty("--_fill-ms", `${this.#reduced ? FILL_MS_REDUCED : FILL_MS}ms`);
  }

  #reflectOpen(on: boolean): void {
    if (this.hasAttribute("open") === on) return;
    this.#reflecting = true;
    this.toggleAttribute("open", on);
    this.#reflecting = false;
  }

  #emit(type: string, detail: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));
  }

  readonly #onCancel = (event: Event): void => {
    // Échap : le scheduler décide (ignoré pendant le chargement sauf dismissible).
    event.preventDefault();
    this.#dispatch({ type: "escape" });
  };

  /** Le navigateur peut fermer le <dialog> malgré preventDefault (2ᵉ Échap dans Chrome). */
  readonly #onDialogClose = (): void => {
    const s = this.#state.status;
    if (s === "brewing" && !this.dismissible) {
      if (this.isConnected && !this.#dialog.open) this.#dialog.showModal();
      return;
    }
    if (s === "brewing" || s === "ready" || s === "error") this.#dispatch({ type: "escape" });
  };

  readonly #onCloseButton = (): void => {
    this.#dispatch({ type: "closeButton" });
  };

  /** Onglet masqué : animations CSS et son en pause (aucune boucle ne tourne pour rien). */
  readonly #onVisibility = (): void => {
    const hidden = document.hidden;
    this.#dialog.toggleAttribute("data-hidden", hidden);
    this.#sound?.pause(hidden);
  };
}

// Propriétés reflétées par un attribut, accesseurs générés sur le prototype (même comportement
// qu'un get/set écrit à la main, en moins de code). Durées : valeur invalide → défaut.
const NUMBER_PROPS = [
  ["showDelay", "show-delay"],
  ["minDuration", "min-duration"],
  ["readyDuration", "ready-duration"],
  ["volume", "volume"],
] as const;
const FLAG_PROPS = [
  ["autoClose", "auto-close"],
  ["dismissible", "dismissible"],
  ["sound", "sound"],
  ["open", "open"],
  ["rotateMessages", "rotate-messages"],
] as const;
/** Attributs à valeurs listées : une valeur inconnue vaut le défaut (DEFAULTS). */
const ENUM_PROPS = [
  ["exit", EXITS],
  ["size", SIZES],
  ["backdrop", BACKDROPS],
] as const;
const proto = LithaCoffeeLoaderElement.prototype;
for (const [prop, attr] of NUMBER_PROPS) {
  Object.defineProperty(proto, prop, {
    configurable: true,
    get(this: HTMLElement): number {
      const raw = this.getAttribute(attr);
      const v = raw === null || raw.trim() === "" ? NaN : Number(raw);
      return Number.isFinite(v) && v >= 0 ? v : DEFAULTS[prop];
    },
    set(this: HTMLElement, value: number) {
      this.setAttribute(attr, String(value));
    },
  });
}
for (const [prop, attr] of FLAG_PROPS) {
  Object.defineProperty(proto, prop, {
    configurable: true,
    get(this: HTMLElement): boolean {
      return this.hasAttribute(attr);
    },
    set(this: HTMLElement, value: boolean) {
      this.toggleAttribute(attr, Boolean(value));
    },
  });
}
for (const [prop, values] of ENUM_PROPS) {
  Object.defineProperty(proto, prop, {
    configurable: true,
    get(this: HTMLElement): string {
      const v = this.getAttribute(prop);
      return (values as readonly string[]).includes(v ?? "") ? (v as string) : DEFAULTS[prop];
    },
    set(this: HTMLElement, value: string) {
      this.setAttribute(prop, String(value));
    },
  });
}
