// Rôle : tests du Web Component (happy-dom) : attributs, méthodes, événements DOM
// (bubbles et composed), ::part(), nettoyage des timers et listeners.
// Imports autorisés : vitest et src/ (via src/index.ts ou src/view/).
// Exigences : F1, F3, F7, F8, F11, F13, F14.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EVENTS, type LithaCoffeeLoaderElement } from "../../src/index";

const NAMES = Object.values(EVENTS);
let el: LithaCoffeeLoaderElement;
let log: Array<{ type: string; detail: unknown; bubbles: boolean; composed: boolean }>;

const dialog = (): HTMLDialogElement => el.shadowRoot!.querySelector("dialog")!;
const button = (): HTMLButtonElement => el.shadowRoot!.querySelector("button")!;
const text = (selector: string): string => el.shadowRoot!.querySelector(selector)!.textContent ?? "";
const lcd = (): string => text(".pct");
/** Événements hors litha-progress, dans l'ordre. */
const types = (): string[] => log.filter((e) => e.type !== "litha-progress").map((e) => e.type);
const details = (type: string): unknown[] => log.filter((e) => e.type === type).map((e) => e.detail);
const last = <T>(items: T[]): T | undefined => items[items.length - 1];

function create(attrs: Record<string, string> = {}): LithaCoffeeLoaderElement {
  const node = document.createElement("litha-coffee-loader");
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  for (const name of NAMES) {
    node.addEventListener(name, (e) => {
      const ce = e as CustomEvent;
      log.push({ type: name, detail: ce.detail, bubbles: ce.bubbles, composed: ce.composed });
    });
  }
  document.body.append(node);
  return node;
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: [
      "setTimeout",
      "clearTimeout",
      "setInterval",
      "clearInterval",
      "performance",
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "Date",
    ],
  });
  log = [];
  el = create();
});

afterEach(() => {
  el.remove();
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("enregistrement et Shadow DOM", () => {
  it("définit <litha-coffee-loader> avec un Shadow DOM ouvert et les six ::part()", () => {
    expect(customElements.get("litha-coffee-loader")).toBeDefined();
    expect(el.shadowRoot).not.toBeNull();
    for (const part of ["dialog", "machine", "glass", "coffee", "message", "close-button"]) {
      expect(el.shadowRoot!.querySelector(`[part="${part}"]`), part).not.toBeNull();
    }
  });

  it("dialog lié au titre et au message ; textes en français par défaut, en anglais avec lang=en", () => {
    expect(dialog().getAttribute("aria-labelledby")).toBe("litha-title");
    expect(dialog().getAttribute("aria-describedby")).toBe("litha-desc");
    expect(text("#litha-title")).toBe("Préparation de votre café");
    expect(text("#litha-desc")).toBe("Le café infuse, vos données aussi.");
    expect(text(".lt")).toBe("Chargement");
    expect(button().textContent).toBe("Fermer");
    el.setAttribute("lang", "en");
    expect(text("#litha-title")).toBe("Preparing your coffee");
    expect(text("#litha-desc")).toBe("The coffee is brewing, and so is your data.");
    expect(text(".lt")).toBe("Loading");
    expect(text(".rt")).toBe("Enjoy your coffee ☕");
    expect(text(".rs")).toBe("Ready to enjoy");
    expect(button().textContent).toBe("Close");
    expect(dialog().getAttribute("lang")).toBe("en");
  });

  it("« Litha Espresso » sur la machine, « Litha » sur le petit verre (une lettre par groupe, sans logo)", () => {
    expect(text(".brand")).toBe("Litha Espresso");
    const letters = [...el.shadowRoot!.querySelectorAll(".lbl .l3")].map((t) => t.textContent).join("");
    // Un seul <text> par lettre (ombre, reflet et lettre en <tspan>).
    expect(el.shadowRoot!.querySelectorAll(".lbl text")).toHaveLength(5);
    expect(letters).toBe("Litha");
  });
});

describe("attributs et propriétés", () => {
  it("valeurs par défaut", () => {
    expect(el.mode).toBe("auto");
    expect(el.showDelay).toBe(300);
    expect(el.minDuration).toBe(1000);
    expect(el.readyDuration).toBe(1600);
    expect(el.autoClose).toBe(false);
    expect(el.dismissible).toBe(false);
    expect(el.sound).toBe(false);
    expect(el.open).toBe(false);
    expect(el.drink).toBe("espresso");
    expect(el.progress).toBe(0);
    expect(el.messages).toEqual([]);
    expect(el.defaultMessages).toBe(true);
    expect(el.theme).toEqual({});
  });

  it("propriété → attribut", () => {
    el.mode = "determinate";
    el.showDelay = 500;
    el.minDuration = 2000;
    el.readyDuration = 800;
    el.autoClose = true;
    el.dismissible = true;
    el.sound = true;
    el.drink = "cappuccino";
    expect(el.getAttribute("mode")).toBe("determinate");
    expect(el.getAttribute("show-delay")).toBe("500");
    expect(el.getAttribute("min-duration")).toBe("2000");
    expect(el.getAttribute("ready-duration")).toBe("800");
    expect(el.hasAttribute("auto-close")).toBe(true);
    expect(el.hasAttribute("dismissible")).toBe(true);
    expect(el.hasAttribute("sound")).toBe(true);
    expect(el.getAttribute("drink")).toBe("cappuccino");
    el.autoClose = false;
    expect(el.hasAttribute("auto-close")).toBe(false);
  });

  it("attribut → propriété, avec valeurs invalides ramenées aux défauts", () => {
    el.setAttribute("mode", "indeterminate");
    el.setAttribute("show-delay", "50");
    el.setAttribute("drink", "long");
    expect(el.mode).toBe("indeterminate");
    expect(el.showDelay).toBe(50);
    expect(el.drink).toBe("long");
    el.setAttribute("mode", "n'importe");
    el.setAttribute("show-delay", "-4");
    el.setAttribute("drink", "latte");
    expect(el.mode).toBe("auto");
    expect(el.showDelay).toBe(300);
    expect(el.drink).toBe("espresso");
  });

  it("drink change les couches du verre (cappuccino : 3 couches)", () => {
    const layers = () => el.shadowRoot!.querySelectorAll(".wv path").length;
    expect(layers()).toBe(2);
    el.drink = "cappuccino";
    expect(layers()).toBe(3);
  });

  it("theme écrit les variables --litha-* sur l'hôte et retire les anciennes", () => {
    el.theme = { primary: "#005C35", milkFoam: "#FFFFFF" };
    expect(el.style.getPropertyValue("--litha-primary")).toBe("#005C35");
    expect(el.style.getPropertyValue("--litha-milk-foam")).toBe("#FFFFFF");
    el.theme = { onPrimary: "#000000" };
    expect(el.style.getPropertyValue("--litha-primary")).toBe("");
    expect(el.style.getPropertyValue("--litha-on-primary")).toBe("#000000");
  });

  it("messages : seules les chaînes sont gardées", () => {
    el.messages = ["Données…", 3 as unknown as string];
    expect(el.messages).toEqual(["Données…"]);
  });
});

describe("anti-flash : show-delay (F10)", () => {
  it("rien ne s'affiche avant 300 ms ; litha-show à 300 ms", () => {
    el.show();
    vi.advanceTimersByTime(299);
    expect(dialog().open).toBe(false);
    expect(types()).toEqual([]);
    expect(el.open).toBe(false);
    vi.advanceTimersByTime(1);
    expect(dialog().open).toBe(true);
    expect(types()).toEqual(["litha-show"]);
    expect(el.open).toBe(true);
  });

  it("événements bubbles et composed", () => {
    el.show();
    vi.advanceTimersByTime(300);
    expect(log[0]).toMatchObject({ type: "litha-show", bubbles: true, composed: true });
  });

  it("finish() avant show-delay : litha-ready puis litha-close { early }, jamais litha-show", () => {
    el.show();
    vi.advanceTimersByTime(100);
    el.finish();
    expect(types()).toEqual(["litha-ready", "litha-close"]);
    expect(details("litha-close")).toEqual([{ reason: "early" }]);
    vi.advanceTimersByTime(5000);
    expect(types()).toEqual(["litha-ready", "litha-close"]);
    expect(dialog().open).toBe(false);
  });

  it("fail(message) avant show-delay : litha-error { error } puis litha-close { early }", () => {
    el.show();
    el.fail("réseau");
    expect(types()).toEqual(["litha-error", "litha-close"]);
    expect(details("litha-error")).toEqual([{ error: "réseau" }]);
    expect(details("litha-close")).toEqual([{ reason: "early" }]);
  });

  it("close() avant show-delay : litha-close { api } seulement", () => {
    el.show();
    el.close();
    expect(types()).toEqual(["litha-close"]);
    expect(details("litha-close")).toEqual([{ reason: "api" }]);
  });
});

describe("état prêt, état erreur et fermeture (F7, F8, F11)", () => {
  it("finish() : le café monte à 100 % puis « Bon café ☕ » et le bouton « Fermer » focalisé", () => {
    el.show();
    vi.advanceTimersByTime(300);
    el.finish();
    expect(types()).toEqual(["litha-show", "litha-ready"]);
    expect(last(details("litha-progress"))).toEqual({ progress: 100 });
    expect(dialog().dataset.state).toBe("finishing");
    expect(dialog().dataset.final).toBeUndefined();
    vi.advanceTimersByTime(300);
    expect(dialog().dataset.state).toBe("ready");
    expect(dialog().dataset.final).toBe("ready");
    expect(text(".rt")).toBe("Bon café ☕");
    expect(text(".rs")).toBe("Prêt à être dégusté");
    expect(lcd()).toBe("READY");
    expect(button().hidden).toBe(false);
    expect(el.shadowRoot!.activeElement).toBe(button());
  });

  it("bouton « Fermer » : fondu puis litha-close { user }", () => {
    el.show();
    vi.advanceTimersByTime(300);
    el.finish();
    vi.advanceTimersByTime(300);
    button().click();
    expect(dialog().dataset.state).toBe("closing");
    vi.advanceTimersByTime(250);
    expect(details("litha-close")).toEqual([{ reason: "user" }]);
    expect(dialog().open).toBe(false);
    expect(el.open).toBe(false);
  });

  it("auto-close : pas de bouton, fermeture à max(visible + 1000, final + 1600), raison auto", () => {
    el.autoClose = true;
    el.show();
    vi.advanceTimersByTime(300);
    el.finish();
    vi.advanceTimersByTime(300);
    expect(button().hidden).toBe(true);
    vi.advanceTimersByTime(1299); // finalAt = 300, échéance 1900
    expect(types()).toEqual(["litha-show", "litha-ready"]);
    vi.advanceTimersByTime(1 + 250);
    expect(details("litha-close")).toEqual([{ reason: "auto" }]);
  });

  it("fail(message) : message personnalisé ; fail() : message par défaut", () => {
    el.show();
    vi.advanceTimersByTime(300);
    el.fail("Serveur indisponible");
    expect(dialog().dataset.state).toBe("error");
    expect(dialog().dataset.final).toBe("error");
    expect(text(".err")).toBe("Serveur indisponible");
    expect(lcd()).toBe("ERROR");
    expect(button().hidden).toBe(false);
    el.show();
    expect(dialog().dataset.final).toBeUndefined();
    el.fail();
    expect(text(".err")).toBe("Oups, le café a débordé… Le chargement a échoué.");
  });

  it("close() pendant le chargement : fondu immédiat, raison api", () => {
    el.show();
    vi.advanceTimersByTime(300);
    el.close();
    vi.advanceTimersByTime(250);
    expect(types()).toEqual(["litha-show", "litha-close"]);
    expect(details("litha-close")).toEqual([{ reason: "api" }]);
  });
});

describe("show() à l'état final : remplacement", () => {
  it("litha-close { replaced } puis litha-show, la fenêtre reste ouverte", () => {
    el.show();
    vi.advanceTimersByTime(300);
    el.finish();
    vi.advanceTimersByTime(300);
    log = [];
    el.show();
    expect(types()).toEqual(["litha-close", "litha-show"]);
    expect(details("litha-close")).toEqual([{ reason: "replaced" }]);
    expect(dialog().open).toBe(true);
    expect(dialog().dataset.state).toBe("brewing");
    expect(button().hidden).toBe(true);
    expect(el.progress).toBe(0);
  });

  it("show() pendant le chargement est sans effet", () => {
    el.show();
    vi.advanceTimersByTime(300);
    el.show();
    expect(types()).toEqual(["litha-show"]);
  });
});

describe("progression (F3–F6)", () => {
  it("mode déterminé : litha-progress à chaque valeur acceptée, 100 → litha-ready", () => {
    el.mode = "determinate";
    el.show();
    vi.advanceTimersByTime(300);
    el.setProgress(40);
    el.setProgress(30); // ignoré : pas de recul
    el.setProgress(40); // égal : pas de changement
    el.setProgress(150);
    expect(details("litha-progress")).toEqual([{ progress: 40 }, { progress: 100 }]);
    expect(types()).toEqual(["litha-show", "litha-ready"]);
    const scene = el.shadowRoot!.querySelector(".scene")!;
    expect(scene.getAttribute("role")).toBe("progressbar");
    expect(scene.getAttribute("aria-valuenow")).toBe("100");
  });

  it("attribut progress : entrée seulement", () => {
    el.mode = "determinate";
    el.show();
    el.setAttribute("progress", "35");
    expect(el.progress).toBe(35);
    el.setAttribute("progress", "abc");
    expect(el.progress).toBe(35);
  });

  it("mode indéterminé : entiers croissants, jamais 90 avant finish(), sans aria-valuenow", () => {
    el.mode = "indeterminate";
    el.show();
    vi.advanceTimersByTime(30_000);
    const values = details("litha-progress").map((d) => (d as { progress: number }).progress);
    expect(values.length).toBeGreaterThan(10);
    expect(values.every((v) => Number.isInteger(v))).toBe(true);
    expect(values.every((v, i) => i === 0 || v > values[i - 1]!)).toBe(true);
    expect(Math.max(...values)).toBeLessThan(90);
    expect(el.shadowRoot!.querySelector(".scene")!.hasAttribute("aria-valuenow")).toBe(false);
    el.finish();
    expect(last(details("litha-progress"))).toEqual({ progress: 100 });
  });

  it("le café est déplacé en translateY dans le clipPath, jamais en scaleY", () => {
    el.mode = "determinate";
    el.show();
    vi.advanceTimersByTime(300);
    const style = (selector: string): string => el.shadowRoot!.querySelector<SVGGElement>(selector)!.style.transform;
    expect(style(".drink")).toBe("translateY(75px)");
    el.setProgress(50);
    expect(style(".drink")).toBe("translateY(37.5px)");
    expect(style(".drink")).not.toContain("scale");
    expect(el.shadowRoot!.querySelector(".drink")!.closest("[clip-path]")!.getAttribute("clip-path")).toBe("url(#lc-cup)");
    // Le tas de grains s'enfonce et l'eau baisse avec le niveau (eau : jamais sous 30 %).
    expect(style(".pile")).toBe("translateY(39px)");
    expect(style(".water")).toBe("translateY(32.2px)");
    el.setProgress(100);
    expect(style(".pile")).toBe("translateY(78px)");
    expect(style(".water")).toBe("translateY(64.4px)");
  });
});

describe("écran LCD : un seul message, défilé une fois (F12)", () => {
  it("pourcentage aligné à droite sur 3 caractères (« ␣␣0% » … « 100% »)", () => {
    el.mode = "determinate";
    el.show();
    vi.advanceTimersByTime(300);
    expect(lcd()).toBe("\u00A0\u00A00%");
    el.setProgress(7);
    expect(lcd()).toBe("\u00A0\u00A07%");
    el.setProgress(100);
    expect(lcd()).toBe("100%");
  });

  it("pourcentage pendant 1 s, puis le message défile une fois, puis le pourcentage revient", () => {
    el.mode = "determinate";
    el.show();
    vi.advanceTimersByTime(300);
    el.setProgress(42);
    expect(lcd()).toBe("\u00A042%");
    expect(dialog().dataset.lcd).toBeUndefined();
    vi.advanceTimersByTime(1000);
    expect(dialog().dataset.lcd).toBe("msg");
    expect(text(".msg")).toBe("Le café infuse, vos données aussi.");
    vi.advanceTimersByTime(10_000);
    expect(dialog().dataset.lcd).toBeUndefined();
    el.setProgress(60);
    expect(lcd()).toBe("\u00A060%");
    vi.advanceTimersByTime(20_000);
    expect(dialog().dataset.lcd).toBeUndefined();
  });

  it("le premier message personnalisé remplace le message par défaut", () => {
    el.messages = ["Chargement des matchs…", "Second"];
    expect(text("#litha-desc")).toBe("Chargement des matchs…");
    el.show();
    vi.advanceTimersByTime(1300);
    expect(text(".msg")).toBe("Chargement des matchs…");
  });

  it("defaultMessages: false sans message personnalisé : l'écran n'affiche que le pourcentage", () => {
    el.defaultMessages = false;
    el.mode = "determinate";
    el.show();
    vi.advanceTimersByTime(5000);
    expect(dialog().dataset.lcd).toBeUndefined();
    expect(lcd()).toBe("\u00A0\u00A00%");
    expect(text("#litha-desc")).toBe("");
  });
});

describe("attribut open", () => {
  it("l'ajouter appelle show(), le retirer appelle close() (raison api)", () => {
    el.setAttribute("open", "");
    vi.advanceTimersByTime(300);
    expect(types()).toEqual(["litha-show"]);
    el.removeAttribute("open");
    vi.advanceTimersByTime(250);
    expect(details("litha-close")).toEqual([{ reason: "api" }]);
    expect(el.hasAttribute("open")).toBe(false);
  });
});

describe("Échap (F14)", () => {
  const escape = (): Event => {
    const ev = new Event("cancel", { cancelable: true });
    dialog().dispatchEvent(ev);
    return ev;
  };

  it("pendant le chargement sans dismissible : bloqué, aucun événement", () => {
    el.show();
    vi.advanceTimersByTime(300);
    const ev = escape();
    expect(ev.defaultPrevented).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(types()).toEqual(["litha-show"]);
  });

  it("avec dismissible : litha-cancel puis litha-close { cancel }", () => {
    el.dismissible = true;
    el.show();
    vi.advanceTimersByTime(300);
    escape();
    vi.advanceTimersByTime(250);
    expect(types()).toEqual(["litha-show", "litha-cancel", "litha-close"]);
    expect(details("litha-close")).toEqual([{ reason: "cancel" }]);
  });

  it("à l'état final : fermeture, raison user", () => {
    el.show();
    vi.advanceTimersByTime(300);
    el.finish();
    escape();
    vi.advanceTimersByTime(250);
    expect(details("litha-close")).toEqual([{ reason: "user" }]);
  });
});

describe("retrait du DOM", () => {
  it.each(["pending", "brewing", "ready"] as const)("pendant %s : aucun événement, aucun timer restant", (phase) => {
    el.show();
    if (phase !== "pending") vi.advanceTimersByTime(300);
    if (phase === "ready") el.finish();
    const before = log.length;
    el.remove();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(10_000);
    expect(log.length).toBe(before);
    expect(dialog().open).toBe(false);
  });

  it("un show() après réinsertion démarre un chargement normal", () => {
    el.show();
    vi.advanceTimersByTime(300);
    el.remove();
    document.body.append(el);
    log = [];
    el.show();
    vi.advanceTimersByTime(300);
    expect(types()).toEqual(["litha-show"]);
  });
});

describe("cycle de vie : ordre des événements, hide(), nettoyage complet", () => {
  it("ordre complet : litha-show, litha-progress…, litha-ready, litha-close, une fois chacun", () => {
    el.setAttribute("mode", "determinate");
    el.setAttribute("auto-close", "");
    el.show();
    vi.advanceTimersByTime(300);
    el.setProgress(30);
    el.setProgress(70);
    el.setProgress(100);
    vi.advanceTimersByTime(5000);
    const all = log.map((e) => e.type);
    const compact = all.filter((t, i) => t !== all[i - 1]);
    expect(compact).toEqual(["litha-show", "litha-progress", "litha-ready", "litha-close"]);
    expect(details("litha-progress")).toEqual([{ progress: 30 }, { progress: 70 }, { progress: 100 }]);
    expect(details("litha-close")).toEqual([{ reason: "auto" }]);
  });

  it("show() deux fois : un seul chargement, un seul litha-show", () => {
    el.show();
    vi.advanceTimersByTime(100);
    el.show();
    vi.advanceTimersByTime(300);
    el.show();
    expect(types()).toEqual(["litha-show"]);
  });

  it("hide() pendant le chargement : fondu immédiat, sans état prêt ni erreur", () => {
    el.show();
    vi.advanceTimersByTime(300);
    el.hide();
    expect(dialog().dataset.state).toBe("closing");
    vi.advanceTimersByTime(300);
    expect(types()).toEqual(["litha-show", "litha-close"]);
    expect(details("litha-close")).toEqual([{ reason: "api" }]);
    expect(dialog().open).toBe(false);
  });

  it.each(["pending", "brewing", "finishing", "ready"] as const)(
    "retrait pendant %s : aucun timer, aucun requestAnimationFrame, aucun listener sur document ou window",
    (phase) => {
      el.remove();
      const frames = new Set<number>();
      const raf = window.requestAnimationFrame.bind(window);
      const caf = window.cancelAnimationFrame.bind(window);
      vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
        const id: number = raf((t) => {
          frames.delete(id);
          cb(t);
        });
        frames.add(id);
        return id;
      });
      vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
        frames.delete(id);
        caf(id);
      });
      const listeners = new Map<string, number>();
      for (const target of [document, window] as EventTarget[]) {
        const add = target.addEventListener.bind(target);
        const remove = target.removeEventListener.bind(target);
        const key = (type: string, fn: unknown) => `${target === document ? "document" : "window"}:${type}:${String(fn).length}`;
        vi.spyOn(target, "addEventListener").mockImplementation((type, fn, opts) => {
          listeners.set(key(type, fn), (listeners.get(key(type, fn)) ?? 0) + 1);
          add(type, fn, opts);
        });
        vi.spyOn(target, "removeEventListener").mockImplementation((type, fn, opts) => {
          listeners.set(key(type, fn), (listeners.get(key(type, fn)) ?? 0) - 1);
          remove(type, fn, opts);
        });
      }
      el = create({ mode: "indeterminate" });
      el.show();
      if (phase !== "pending") vi.advanceTimersByTime(300);
      if (phase === "brewing") {
        vi.advanceTimersByTime(500);
        expect(frames.size, "la courbe indéterminée utilise requestAnimationFrame").toBeGreaterThan(0);
      }
      if (phase === "finishing") el.finish();
      if (phase === "ready") {
        el.finish();
        vi.advanceTimersByTime(400);
      }
      expect([...listeners.values()].some((n) => n > 0), "le composant écoute document pendant qu'il est connecté").toBe(true);
      el.remove();
      expect(vi.getTimerCount()).toBe(0);
      expect(frames.size).toBe(0);
      expect([...listeners.entries()].filter(([, n]) => n !== 0)).toEqual([]);
      vi.restoreAllMocks();
    },
  );
});
