// Rôle : tests d'accessibilité (happy-dom) : ARIA de la progressbar (aria-valuetext en mode
// déterminé seulement), annonces aria-live aux paliers (une fois chacun), état prêt et
// erreur, blocage d'Échap, focus du bouton « Fermer », attribut lang.
// Imports autorisés : vitest et src/ (via src/index.ts, src/view/ ou src/a11y/).
// Exigences : F1, F3, F8, F14, F15.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { crossedMilestone } from "../../src/a11y/live-region";
// Enregistre <litha-coffee-loader>.
import "../../src/index";
import type { LithaCoffeeLoaderElement } from "../../src/index";

const NBSP = " ";
let el: LithaCoffeeLoaderElement;
let announcements: string[];
let observer: MutationObserver;
let events: string[];

const shadow = <T extends Element>(selector: string): T => el.shadowRoot!.querySelector<T>(selector)!;
const bar = (): HTMLElement => shadow(".scene");
const live = (): HTMLElement => shadow(".live");
/** Laisse passer les MutationObserver (microtâches) et les timers. */
const tick = (ms = 0): Promise<unknown> => vi.advanceTimersByTimeAsync(ms);

async function open(attrs: Record<string, string> = {}): Promise<void> {
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.show();
  await tick(300);
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "performance", "requestAnimationFrame", "cancelAnimationFrame", "Date"],
  });
  el = document.createElement("litha-coffee-loader");
  events = [];
  el.addEventListener("litha-close", (e) => events.push(`close:${(e as CustomEvent).detail.reason}`));
  el.addEventListener("litha-cancel", () => events.push("cancel"));
  document.body.append(el);
  announcements = [];
  observer = new MutationObserver(() => {
    const text = live().textContent ?? "";
    if (text !== "") announcements.push(text);
  });
  observer.observe(live(), { childList: true, characterData: true, subtree: true });
});

afterEach(() => {
  observer.disconnect();
  el.remove();
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("progressbar", () => {
  it("role, bornes et nom accessible", () => {
    expect(bar().getAttribute("role")).toBe("progressbar");
    expect(bar().getAttribute("aria-valuemin")).toBe("0");
    expect(bar().getAttribute("aria-valuemax")).toBe("100");
    expect(bar().getAttribute("aria-labelledby")).toBe("litha-title");
  });

  it("mode déterminé : aria-valuenow et aria-valuetext « Remplissage : 60 % »", async () => {
    await open({ mode: "determinate" });
    expect(bar().getAttribute("aria-valuetext")).toBe(`Remplissage${NBSP}: 0${NBSP}%`);
    el.setProgress(60);
    expect(bar().getAttribute("aria-valuenow")).toBe("60");
    expect(bar().getAttribute("aria-valuetext")).toBe(`Remplissage${NBSP}: 60${NBSP}%`);
  });

  it("en anglais : « Filling: 60% », mis à jour au changement de langue", async () => {
    await open({ mode: "determinate", lang: "en" });
    el.setProgress(60);
    expect(bar().getAttribute("aria-valuetext")).toBe("Filling: 60%");
    el.setAttribute("lang", "fr");
    expect(bar().getAttribute("aria-valuetext")).toBe(`Remplissage${NBSP}: 60${NBSP}%`);
  });

  it("mode indéterminé : ni aria-valuenow ni aria-valuetext", async () => {
    await open({ mode: "indeterminate" });
    await tick(3000);
    expect(bar().hasAttribute("aria-valuenow")).toBe(false);
    expect(bar().hasAttribute("aria-valuetext")).toBe(false);
  });

  it("mode auto : sans valeur jusqu'au premier setProgress(), puis avec", async () => {
    await open();
    await tick(2000);
    expect(bar().hasAttribute("aria-valuetext")).toBe(false);
    el.setProgress(70);
    expect(bar().getAttribute("aria-valuenow")).not.toBeNull();
    expect(bar().getAttribute("aria-valuetext")).toMatch(/^Remplissage/);
  });
});

describe("annonces aria-live", () => {
  it("région live polie, distincte du message de l'écran LCD", () => {
    expect(live().getAttribute("aria-live")).toBe("polite");
    expect(shadow("dialog").getAttribute("aria-describedby")).toBe("litha-desc");
    expect(live().id).not.toBe("litha-desc");
  });

  it("paliers 25 / 50 / 75 % en mode déterminé, une fois chacun, jamais à chaque pour cent", async () => {
    await open({ mode: "determinate" });
    for (const n of [5, 10, 20, 26, 30, 40, 49, 51, 60, 74, 75, 80, 90, 99]) {
      el.setProgress(n);
      await tick();
    }
    expect(announcements).toEqual([25, 50, 75].map((n) => `Remplissage${NBSP}: ${n}${NBSP}%`));
  });

  it("un saut de plusieurs paliers n'annonce que le plus haut", async () => {
    await open({ mode: "determinate", lang: "en" });
    el.setProgress(80);
    await tick();
    expect(announcements).toEqual(["Filling: 75%"]);
  });

  it("état prêt annoncé une fois, sans palier à 100 %", async () => {
    await open({ mode: "determinate" });
    el.setProgress(60);
    await tick();
    el.setProgress(100);
    await tick(300);
    expect(announcements).toEqual([`Remplissage${NBSP}: 50${NBSP}%`, "Bon café"]);
  });

  it("état erreur annoncé avec le message affiché", async () => {
    await open({ mode: "determinate" });
    el.fail();
    await tick();
    expect(announcements).toEqual(["Oups, le café a débordé… Le chargement a échoué."]);
  });

  it("mode indéterminé : aucune annonce pendant le remplissage, seulement l'état prêt", async () => {
    await open({ mode: "indeterminate" });
    await tick(8000);
    expect(announcements).toEqual([]);
    el.finish();
    await tick(300);
    expect(announcements).toEqual(["Bon café"]);
  });

  it("mode auto : la courbe n'est pas annoncée ; l'erreur l'est", async () => {
    await open();
    await tick(8000);
    expect(announcements).toEqual([]);
    el.fail("Réseau indisponible");
    await tick();
    expect(announcements).toEqual(["Réseau indisponible"]);
  });

  it("région vidée et paliers remis à zéro à chaque nouveau chargement", async () => {
    await open({ mode: "determinate" });
    el.setProgress(30);
    el.finish();
    await tick(300);
    el.show(); // remplacement
    await tick();
    expect(live().textContent).toBe("");
    el.setProgress(30);
    await tick();
    expect(announcements.filter((a) => a.includes("25"))).toHaveLength(2);
  });

  it("crossedMilestone : plus haut palier franchi au-dessus du dernier annoncé", () => {
    const m = [25, 50, 75];
    expect(crossedMilestone(m, 0, 24)).toBe(0);
    expect(crossedMilestone(m, 0, 25)).toBe(25);
    expect(crossedMilestone(m, 25, 49)).toBe(0);
    expect(crossedMilestone(m, 0, 99)).toBe(75);
    expect(crossedMilestone(m, 75, 100)).toBe(0);
  });
});

describe("clavier et focus", () => {
  const escape = (): boolean => shadow("dialog").dispatchEvent(new Event("cancel", { cancelable: true }));

  it("Échap bloqué pendant le chargement sans dismissible", async () => {
    await open();
    expect(escape()).toBe(false);
    await tick(1000);
    expect(shadow<HTMLDialogElement>("dialog").dataset.state).toBe("brewing");
    expect(events).toEqual([]);
  });

  it("Échap pendant le chargement avec dismissible : litha-cancel puis fermeture \"cancel\"", async () => {
    await open({ dismissible: "" });
    escape();
    await tick(250);
    expect(events).toEqual(["cancel", "close:cancel"]);
  });

  it("Échap autorisé à l'état final : fermeture \"user\"", async () => {
    await open();
    el.finish();
    await tick(300);
    escape();
    await tick(250);
    expect(events).toEqual(["close:user"]);
  });

  it("bouton « Fermer » affiché et focalisé à l'état final sans auto-close", async () => {
    await open();
    el.finish();
    await tick(300);
    const button = shadow<HTMLButtonElement>(".close");
    expect(button.hidden).toBe(false);
    expect(el.shadowRoot!.activeElement).toBe(button);
    expect(button.textContent).toBe("Fermer");
    button.click();
    await tick(250);
    expect(events).toEqual(["close:user"]);
  });

  it("bouton « Fermer » focalisé aussi à l'état erreur", async () => {
    await open();
    el.fail();
    await tick();
    expect(el.shadowRoot!.activeElement).toBe(shadow(".close"));
  });

  it("pas de bouton avec auto-close", async () => {
    await open({ "auto-close": "" });
    el.finish();
    await tick(300);
    expect(shadow<HTMLButtonElement>(".close").hidden).toBe(true);
  });
});

describe("langue", () => {
  it("l'attribut lang est appliqué au contenu du Shadow DOM", async () => {
    el.setAttribute("lang", "en");
    await open();
    expect(shadow("dialog").getAttribute("lang")).toBe("en");
    expect(shadow("#litha-title").textContent).not.toBe("");
  });
});
