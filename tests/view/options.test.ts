// Rôle : tests des options ajoutées après l'étape 7 : sortie instantanée (`exit="instant"`),
// taille, fond, textes remplaçables, messages en rotation, pourcentage en texte, alias hide()
// et track(), balise <litha-loader>, pause quand l'onglet est masqué, aria-modal.
// Imports autorisés : vitest et src/.
// Exigences : F5, F7, F9, F12, F15, F18, F19.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LithaLoader, type LithaCoffeeLoaderElement } from "../../src/index";

const NBSP = " ";
let el: LithaCoffeeLoaderElement;
let events: string[];

const shadow = <T extends Element>(selector: string): T => el.shadowRoot!.querySelector<T>(selector)!;
const dialog = (): HTMLDialogElement => shadow("dialog");
const tick = (ms = 0): Promise<unknown> => vi.advanceTimersByTimeAsync(ms);

function track(target: EventTarget): void {
  for (const type of ["litha-show", "litha-ready", "litha-error", "litha-close"]) {
    target.addEventListener(type, (e) => {
      const reason = (e as CustomEvent<{ reason?: string } | null>).detail?.reason;
      events.push(reason ? `${type}:${reason}` : type);
    });
  }
}

async function open(attrs: Record<string, string> = {}): Promise<void> {
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.show();
  await tick(300);
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "performance", "requestAnimationFrame", "cancelAnimationFrame", "Date"],
  });
  events = [];
  el = document.createElement("litha-coffee-loader");
  track(el);
  document.body.append(el);
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("1.1.0 : done(), ready-duration=0, fondu de 150 ms, --litha-green, --litha-backdrop", () => {
  it("done() est un alias de finish() (élément et LithaLoader)", async () => {
    await open({ "auto-close": "" });
    el.done();
    expect(events).toEqual(["litha-show", "litha-ready"]);
    const loader = new LithaLoader({ showDelay: 0 });
    const finish = vi.spyOn(loader, "finish");
    loader.done();
    expect(finish).toHaveBeenCalledOnce();
  });

  it("ready-duration=0 et min-duration=0 : fondu dès done(), même sans auto-close, litha-close 150 ms après", async () => {
    await open({ "min-duration": "0", "ready-duration": "0" });
    el.done();
    expect(dialog().dataset.state).toBe("closing");
    await tick(149);
    expect(events).toEqual(["litha-show", "litha-ready"]);
    await tick(1);
    expect(events).toEqual(["litha-show", "litha-ready", "litha-close:auto"]);
  });

  it("--litha-green pilote le vert ; ::backdrop lit --litha-backdrop (transparent par défaut)", async () => {
    const css = [...el.shadowRoot!.querySelectorAll("style")].map((s) => s.textContent).join("") + [...(el.shadowRoot!.adoptedStyleSheets ?? [])].map((sh) => [...sh.cssRules].map((r) => r.cssText).join("")).join("");
    expect(css).toContain("--litha-green:#2A663C");
    expect(css).toContain("--litha-primary:var(--litha-green)");
    expect(css).toMatch(/dialog::backdrop\{background:var\(--litha-backdrop,none\)/);
  });
});

describe("exit=\"instant\" : disparition dans la même tâche", () => {
  it("finish() ferme tout de suite : pas d'état prêt, pas de min-duration", async () => {
    await open({ exit: "instant" });
    el.finish();
    // Même tâche, sans timer : la fenêtre est déjà fermée et litha-close émis.
    expect(dialog().open).toBe(false);
    expect(dialog().dataset.state).toBe("closed");
    expect(el.hasAttribute("open")).toBe(false);
    expect(events).toEqual(["litha-show", "litha-ready", "litha-close:auto"]);
  });

  it("setProgress(100) ferme immédiatement", async () => {
    await open({ exit: "instant", mode: "determinate" });
    el.setProgress(40);
    el.setProgress(100);
    expect(dialog().open).toBe(false);
    expect(events.slice(-1)).toEqual(["litha-close:auto"]);
  });

  it("l'état erreur reste affiché (il n'y a pas de page suivante à montrer)", async () => {
    await open({ exit: "instant" });
    el.fail();
    expect(dialog().dataset.final).toBe("error");
    expect(dialog().open).toBe(true);
  });

  it("par défaut (exit=\"ready\") : état prêt animé, comme avant", async () => {
    await open();
    el.finish();
    expect(dialog().open).toBe(true);
    expect(events).toEqual(["litha-show", "litha-ready"]);
  });

  it("wrap() en mode instantané : l'élément est retiré avant que le code suivant l'await s'exécute", async () => {
    let removedBeforeContinuation = false;
    const op = new Promise<string>((resolve) => setTimeout(() => resolve("page"), 1000));
    const result = LithaLoader.wrap(op, { exit: "instant" }).then((v) => {
      removedBeforeContinuation = document.querySelectorAll("litha-coffee-loader").length === 1; // seul `el` reste
      return v;
    });
    await tick(1000);
    await expect(result).resolves.toBe("page");
    expect(removedBeforeContinuation).toBe(true);
  });
});

describe("taille, fond et sortie : attributs et propriétés", () => {
  it("valeurs par défaut et valeurs inconnues", () => {
    expect([el.exit, el.size, el.backdrop, el.volume]).toEqual(["ready", "md", "none", 0.5]);
    el.setAttribute("size", "xl");
    el.setAttribute("backdrop", "noir");
    el.setAttribute("exit", "vite");
    expect([el.exit, el.size, el.backdrop]).toEqual(["ready", "md", "none"]);
    el.size = "lg";
    el.backdrop = "blur";
    el.exit = "instant";
    expect([el.getAttribute("size"), el.getAttribute("backdrop"), el.getAttribute("exit")]).toEqual(["lg", "blur", "instant"]);
  });

  it("LithaLoader recopie les nouvelles options en attributs", async () => {
    const loader = new LithaLoader({ exit: "instant", size: "sm", backdrop: "dim", volume: 0.8, rotateMessages: true });
    loader.show();
    const created = document.querySelectorAll("litha-coffee-loader")[1]!;
    expect(created.getAttribute("exit")).toBe("instant");
    expect(created.getAttribute("size")).toBe("sm");
    expect(created.getAttribute("backdrop")).toBe("dim");
    expect(created.getAttribute("volume")).toBe("0.8");
    expect(created.hasAttribute("rotate-messages")).toBe(true);
    loader.destroy();
  });
});

describe("textes", () => {
  it("français par défaut (« Chargement »), remplaçables par `texts`", () => {
    expect(shadow(".lt").textContent).toBe("Chargement");
    el.texts = { loading: "Un instant", ready: "C'est prêt", close: "OK" };
    expect(shadow(".lt").textContent).toBe("Un instant");
    expect(shadow(".rt").textContent).toBe("C'est prêt");
    expect(shadow(".close").textContent).toBe("OK");
    expect(shadow(".rs").textContent).toBe("Prêt à être dégusté");
  });

  it("messages en rotation toutes les 2 s, seulement avec rotate-messages", async () => {
    await open();
    await tick(4000);
    expect(shadow(".lt").textContent).toBe("Chargement");
    el.close();
    await tick(300);
    el.setAttribute("rotate-messages", "");
    el.texts = { rotating: ["Un", "Deux"] };
    el.show();
    await tick(300);
    await tick(2000);
    expect(shadow(".lt").textContent).toBe("Un");
    await tick(2000);
    expect(shadow(".lt").textContent).toBe("Deux");
    el.finish();
    await tick(4000);
    expect(shadow(".lt").textContent).toBe("Deux"); // rotation arrêtée à l'état final
  });

  it("mouvements réduits : pas de rotation des messages", async () => {
    const realMatchMedia = window.matchMedia.bind(window);
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => {
      const mql = realMatchMedia(query);
      return query.includes("reduced-motion") ? Object.defineProperty(mql, "matches", { value: true }) : mql;
    });
    el.remove();
    el = document.createElement("litha-coffee-loader");
    document.body.append(el);
    el.texts = { rotating: ["Un", "Deux"] };
    await open({ "rotate-messages": "" });
    await tick(4500);
    expect(shadow(".lt").textContent).toBe("Chargement");
    vi.restoreAllMocks();
  });

  it("pourcentage en texte en mode déterminé (« 42 % »)", async () => {
    await open({ mode: "determinate" });
    el.setProgress(42);
    expect(dialog().hasAttribute("data-pct")).toBe(true);
    expect(shadow(".pc").textContent).toBe(`42${NBSP}%`);
  });

  it("pas de pourcentage en texte en mode indéterminé (sans mouvements réduits)", async () => {
    await open({ mode: "indeterminate" });
    await tick(1000);
    expect(dialog().hasAttribute("data-pct")).toBe(false);
  });
});

describe("alias et accessibilité", () => {
  it("hide() ferme comme close()", async () => {
    await open();
    el.hide();
    await tick(300);
    expect(events.slice(-1)).toEqual(["litha-close:api"]);
  });

  it("LithaLoader.track() = wrap(), et track() d'instance", async () => {
    expect(LithaLoader.track).toBeTypeOf("function");
    const loader = new LithaLoader({ autoClose: true });
    const op = new Promise<number>((resolve) => setTimeout(() => resolve(7), 600));
    const done = loader.track(op);
    await tick(600);
    await expect(done).resolves.toBe(7);
    await tick(3000);
    expect(document.querySelectorAll("litha-coffee-loader")).toHaveLength(1);
  });

  it("<litha-loader> est un alias de la balise", () => {
    const alias = document.createElement("litha-loader");
    expect(alias).toBeInstanceOf(customElements.get("litha-coffee-loader")!);
    expect(alias.shadowRoot!.querySelector("dialog")).not.toBeNull();
  });

  it("dialog modal : aria-modal et aria-labelledby", () => {
    expect(dialog().getAttribute("aria-modal")).toBe("true");
    expect(dialog().getAttribute("aria-labelledby")).toBe("litha-title");
  });

  it("onglet masqué : animations en pause, listener retiré au retrait du DOM", async () => {
    await open();
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(dialog().hasAttribute("data-hidden")).toBe(true);
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(dialog().hasAttribute("data-hidden")).toBe(false);
    const remove = vi.spyOn(document, "removeEventListener");
    el.remove();
    expect(remove).toHaveBeenCalledWith("visibilitychange", expect.any(Function));
  });
});
