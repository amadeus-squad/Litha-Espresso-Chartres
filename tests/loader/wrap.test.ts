// Rôle : tests de LithaLoader et wrap() (happy-dom) : résolution et rejet propagés,
// waitForClose, wrap() simultanés sur une seule fenêtre, remplacement "replaced", callbacks,
// retrait de l'élément, destroy().
// Imports autorisés : vitest et src/ (via src/index.ts ou src/loader/).
// Exigences : F9, F10, F11, F13.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EVENTS, LithaLoader, type LithaCoffeeLoaderElement } from "../../src/index";

const NAMES = Object.values(EVENTS);
let log: Array<{ type: string; detail: unknown }>;
const onDocEvent = (e: Event): void => {
  log.push({ type: e.type, detail: (e as CustomEvent).detail });
};

/** Événements hors litha-progress, avec la raison de litha-close. */
const types = (): string[] =>
  log
    .filter((e) => e.type !== "litha-progress")
    .map((e) => (e.type === "litha-close" ? `close:${(e.detail as { reason: string }).reason}` : e.type));
const elements = (): LithaCoffeeLoaderElement[] => [...document.querySelectorAll("litha-coffee-loader")];
const only = (): LithaCoffeeLoaderElement => {
  const list = elements();
  expect(list).toHaveLength(1);
  return list[0]!;
};
const stateOf = (el: LithaCoffeeLoaderElement): string | undefined =>
  el.shadowRoot!.querySelector("dialog")!.dataset.state;

function deferred<T = unknown>(): { promise: Promise<T>; resolve: (v: T) => void; reject: (e: unknown) => void } {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Suit le règlement d'une promesse sans l'attendre. */
function track<T>(p: Promise<T>): { settled: boolean; value?: T; error?: unknown } {
  const out: { settled: boolean; value?: T; error?: unknown } = { settled: false };
  p.then(
    (value) => Object.assign(out, { settled: true, value }),
    (error: unknown) => Object.assign(out, { settled: true, error }),
  );
  return out;
}

const tick = (ms = 0): Promise<unknown> => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "performance", "requestAnimationFrame", "cancelAnimationFrame", "Date"],
  });
  log = [];
  for (const name of NAMES) document.addEventListener(name, onDocEvent);
});

afterEach(() => {
  for (const name of NAMES) document.removeEventListener(name, onDocEvent);
  // Retrait par un tiers : remet aussi à zéro la fenêtre partagée.
  for (const el of elements()) el.remove();
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("LithaLoader", () => {
  it("ne touche pas au DOM à la construction ; crée l'élément au premier show()", async () => {
    const loader = new LithaLoader({ lang: "en", drink: "long", autoClose: true, showDelay: 100 });
    expect(elements()).toHaveLength(0);
    loader.show();
    const el = only();
    expect(el.parentElement).toBe(document.body);
    expect(el.getAttribute("lang")).toBe("en");
    expect(el.drink).toBe("long");
    expect(el.autoClose).toBe(true);
    expect(el.showDelay).toBe(100);
    await tick(100);
    expect(types()).toEqual(["litha-show"]);
  });

  it("applique theme, messages et defaultMessages à l'élément", () => {
    const loader = new LithaLoader({ theme: { primary: "#123456" }, messages: ["Bonjour"], defaultMessages: false });
    loader.show();
    const el = only();
    expect(el.style.getPropertyValue("--litha-primary")).toBe("#123456");
    expect(el.messages).toEqual(["Bonjour"]);
    expect(el.defaultMessages).toBe(false);
  });

  it("appelle les callbacks en plus des événements DOM, avec detail.error et detail.reason", async () => {
    const calls: unknown[][] = [];
    const loader = new LithaLoader({
      onShow: () => calls.push(["show"]),
      onReady: () => calls.push(["ready"]),
      onError: (error) => calls.push(["error", error]),
      onCancel: () => calls.push(["cancel"]),
      onClose: (reason) => calls.push(["close", reason]),
    });
    loader.show();
    await tick(300);
    loader.fail("Serveur indisponible");
    loader.close();
    await tick(250);
    expect(calls).toEqual([["show"], ["error", "Serveur indisponible"], ["close", "api"]]);
    expect(types()).toEqual(["litha-show", "litha-error", "close:api"]);

    calls.length = 0;
    const cancellable = new LithaLoader({
      dismissible: true,
      onCancel: () => calls.push(["cancel"]),
      onClose: (reason) => calls.push(["close", reason]),
    });
    cancellable.show();
    await tick(300);
    only().shadowRoot!.querySelector("dialog")!.dispatchEvent(new Event("cancel", { cancelable: true }));
    await tick(250);
    expect(calls).toEqual([["cancel"], ["close", "cancel"]]);
  });

  it("retire l'élément après litha-close, puis en recrée un au show() suivant", async () => {
    const loader = new LithaLoader({ autoClose: true });
    loader.show();
    await tick(300);
    loader.finish();
    await tick(1600 + 250);
    expect(types()).toEqual(["litha-show", "litha-ready", "close:auto"]);
    expect(elements()).toHaveLength(0);
    loader.show();
    expect(elements()).toHaveLength(1);
  });

  it("garde l'élément après un remplacement (\"replaced\")", async () => {
    const reasons: string[] = [];
    const loader = new LithaLoader({ onClose: (r) => reasons.push(r) });
    loader.show();
    await tick(300);
    const el = only();
    loader.finish();
    loader.show();
    expect(reasons).toEqual(["replaced"]);
    expect(only()).toBe(el);
    expect(el.isConnected).toBe(true);
    expect(types()).toEqual(["litha-show", "litha-ready", "close:replaced", "litha-show"]);
  });

  it("destroy() retire l'élément et ses listeners, sans événement ni timer restant", async () => {
    const onShow = vi.fn();
    const loader = new LithaLoader({ onShow });
    loader.show();
    await tick(300);
    const el = only();
    loader.destroy();
    expect(elements()).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
    expect(types()).toEqual(["litha-show"]);
    el.dispatchEvent(new CustomEvent("litha-show"));
    expect(onShow).toHaveBeenCalledTimes(1);
    expect(() => loader.destroy()).not.toThrow();
  });

  it("retrait par un tiers : aucun événement, et le show() suivant crée un nouvel élément", async () => {
    const loader = new LithaLoader();
    loader.show();
    await tick(300);
    const el = only();
    el.remove();
    expect(types()).toEqual(["litha-show"]);
    loader.show();
    expect(only()).not.toBe(el);
  });
});

describe("LithaLoader.wrap", () => {
  it("propage le résultat dès la fin de l'opération, pendant que la fenêtre termine son animation", async () => {
    const op = deferred<number>();
    const result = track(LithaLoader.wrap(op.promise));
    await tick(300);
    const el = only();
    op.resolve(42);
    await tick();
    expect(result).toEqual({ settled: true, value: 42 });
    expect(el.isConnected).toBe(true);
    expect(types()).toEqual(["litha-show", "litha-ready"]);
  });

  it("propage l'erreur : état erreur avec le message par défaut, raison dans detail.error", async () => {
    const op = deferred();
    const error = new Error("boom");
    const onError = vi.fn();
    const result = track(LithaLoader.wrap(op.promise, { onError }));
    await tick(300);
    op.reject(error);
    await tick();
    expect(result.error).toBe(error);
    expect(onError).toHaveBeenCalledWith(error);
    expect(log.find((e) => e.type === "litha-error")?.detail).toEqual({ error });
    expect(only().shadowRoot!.querySelector(".err")!.textContent).toBe("Oups, le café a débordé… Le chargement a échoué.");
  });

  it("une raison de rejet de type texte n'est pas affichée (message par défaut)", async () => {
    const op = deferred();
    const result = track(LithaLoader.wrap(op.promise));
    await tick(300);
    op.reject("détail technique");
    await tick();
    expect(result.error).toBe("détail technique");
    expect(only().shadowRoot!.querySelector(".err")!.textContent).toBe("Oups, le café a débordé… Le chargement a échoué.");
  });

  it("accepte une valeur qui n'est pas une promesse", async () => {
    await expect(LithaLoader.wrap(7)).resolves.toBe(7);
  });

  it("rien ne s'affiche si l'opération se termine avant show-delay", async () => {
    const op = deferred<string>();
    const result = track(LithaLoader.wrap(op.promise));
    await tick(200);
    op.resolve("ok");
    await tick();
    expect(result.value).toBe("ok");
    expect(types()).toEqual(["litha-ready", "close:early"]);
    expect(elements()).toHaveLength(0);
    await tick(1000);
    expect(types()).not.toContain("litha-show");
  });

  it("wrap() simultanés : une seule fenêtre, état final à la dernière opération", async () => {
    const a = deferred<string>();
    const b = deferred<string>();
    const ra = track(LithaLoader.wrap(a.promise));
    await tick(100);
    const rb = track(LithaLoader.wrap(b.promise));
    await tick(200);
    const el = only();
    expect(types()).toEqual(["litha-show"]);
    a.resolve("a");
    await tick();
    expect(ra.value).toBe("a");
    expect(rb.settled).toBe(false);
    expect(stateOf(el)).toBe("brewing");
    b.resolve("b");
    await tick();
    expect(rb.value).toBe("b");
    expect(types()).toEqual(["litha-show", "litha-ready"]);
    expect(only()).toBe(el);
  });

  it("plusieurs échecs : état erreur avec le premier, chaque promesse avec sa propre erreur", async () => {
    const [a, b, c] = [deferred(), deferred(), deferred()];
    const e1 = new Error("1");
    const e2 = new Error("2");
    const ra = track(LithaLoader.wrap(a.promise));
    const rb = track(LithaLoader.wrap(b.promise));
    const rc = track(LithaLoader.wrap(c.promise));
    await tick(300);
    b.reject(e1);
    await tick();
    a.reject(e2);
    await tick();
    expect(types()).toEqual(["litha-show"]);
    c.resolve("c");
    await tick();
    expect([rb.error, ra.error, rc.value]).toEqual([e1, e2, "c"]);
    expect(log.filter((e) => e.type === "litha-error").map((e) => e.detail)).toEqual([{ error: e1 }]);
  });

  it("les options du premier wrap() s'appliquent ; celles des suivants sont ignorées", async () => {
    const first = { onShow: vi.fn(), onReady: vi.fn() };
    const second = { onShow: vi.fn(), onReady: vi.fn() };
    const a = deferred();
    const b = deferred();
    void LithaLoader.wrap(a.promise, { lang: "en", drink: "long", ...first });
    void LithaLoader.wrap(b.promise, { lang: "fr", drink: "cappuccino", showDelay: 0, ...second });
    await tick(299);
    expect(types()).toEqual([]);
    await tick(1);
    const el = only();
    expect(el.getAttribute("lang")).toBe("en");
    expect(el.drink).toBe("long");
    a.resolve(1);
    b.resolve(2);
    await tick();
    expect(first.onShow).toHaveBeenCalledTimes(1);
    expect(first.onReady).toHaveBeenCalledTimes(1);
    expect(second.onShow).not.toHaveBeenCalled();
    expect(second.onReady).not.toHaveBeenCalled();
  });

  it("waitForClose est propre à chaque appel", async () => {
    const a = deferred<string>();
    const b = deferred<string>();
    const ra = track(LithaLoader.wrap(a.promise, { autoClose: true }));
    const rb = track(LithaLoader.wrap(b.promise, { waitForClose: true }));
    await tick(300);
    a.resolve("a");
    b.resolve("b");
    await tick();
    expect(ra.value).toBe("a");
    expect(rb.settled).toBe(false);
    await tick(1599);
    expect(rb.settled).toBe(false);
    await tick(1 + 250);
    expect(types()).toEqual(["litha-show", "litha-ready", "close:auto"]);
    expect(rb.value).toBe("b");
    expect(elements()).toHaveLength(0);
  });

  it("waitForClose : rejet transmis après la fermeture", async () => {
    const op = deferred();
    const error = new Error("ko");
    const result = track(LithaLoader.wrap(op.promise, { waitForClose: true, autoClose: true }));
    await tick(300);
    op.reject(error);
    await tick();
    expect(result.settled).toBe(false);
    await tick(1600 + 250);
    expect(result.error).toBe(error);
  });

  it("wrap() pendant l'état final : remplacement sans show-delay, avec les nouvelles options", async () => {
    const closes: string[] = [];
    const a = deferred();
    const ra = track(LithaLoader.wrap(a.promise, { waitForClose: true, onClose: (r) => closes.push(`a:${r}`) }));
    await tick(300);
    const el = only();
    a.resolve("a");
    await tick();
    expect(ra.settled).toBe(false);
    const b = deferred();
    const onShow = vi.fn();
    void LithaLoader.wrap(b.promise, { lang: "en", onShow, onClose: (r) => closes.push(`b:${r}`) });
    expect(types()).toEqual(["litha-show", "litha-ready", "close:replaced", "litha-show"]);
    expect(onShow).toHaveBeenCalledTimes(1);
    expect(closes).toEqual(["a:replaced"]);
    expect(only()).toBe(el);
    expect(el.getAttribute("lang")).toBe("en");
    expect(stateOf(el)).toBe("brewing");
    await tick();
    expect(ra.value).toBe("a");
    b.resolve("b");
    await tick();
    expect(types().slice(-1)).toEqual(["litha-ready"]);
  });

  it("wrap() pendant le fondu de fermeture : remplacement", async () => {
    const a = deferred();
    void LithaLoader.wrap(a.promise, { autoClose: true });
    await tick(300);
    a.resolve(1);
    await tick(1600 + 100);
    expect(stateOf(only())).toBe("closing");
    void LithaLoader.wrap(deferred().promise);
    expect(types()).toEqual(["litha-show", "litha-ready", "close:replaced", "litha-show"]);
    expect(elements()).toHaveLength(1);
  });

  it("Échap avec dismissible : l'opération n'est pas interrompue, sa promesse se règle normalement", async () => {
    const op = deferred<string>();
    const result = track(LithaLoader.wrap(op.promise, { dismissible: true, waitForClose: true }));
    await tick(300);
    only().shadowRoot!.querySelector("dialog")!.dispatchEvent(new Event("cancel", { cancelable: true }));
    await tick(250);
    expect(types()).toEqual(["litha-show", "litha-cancel", "close:cancel"]);
    expect(elements()).toHaveLength(0);
    expect(result.settled).toBe(false);
    op.resolve("fini");
    await tick();
    expect(result.value).toBe("fini");
    expect(types()).toEqual(["litha-show", "litha-cancel", "close:cancel"]);
    expect(elements()).toHaveLength(0);
  });

  it("un wrap() après une annulation ouvre une nouvelle fenêtre", async () => {
    const a = deferred();
    void LithaLoader.wrap(a.promise, { dismissible: true });
    await tick(300);
    only().shadowRoot!.querySelector("dialog")!.dispatchEvent(new Event("cancel", { cancelable: true }));
    await tick(250);
    void LithaLoader.wrap(deferred().promise);
    await tick(300);
    expect(elements()).toHaveLength(1);
    a.resolve(1);
    await tick();
    expect(types()).toEqual(["litha-show", "litha-cancel", "close:cancel", "litha-show"]);
  });

  it("retrait de l'élément par un tiers : aucun événement, waitForClose réglée dès la fin de l'opération", async () => {
    const a = deferred<string>();
    const b = deferred<string>();
    const ra = track(LithaLoader.wrap(a.promise, { waitForClose: true }));
    const rb = track(LithaLoader.wrap(b.promise, { waitForClose: true }));
    await tick(300);
    a.resolve("a");
    await tick();
    expect(ra.settled).toBe(false);
    only().remove();
    await tick();
    expect(ra.value).toBe("a");
    expect(rb.settled).toBe(false);
    b.resolve("b");
    await tick();
    expect(rb.value).toBe("b");
    expect(types()).toEqual(["litha-show"]);
    expect(elements()).toHaveLength(0);
    // L'état partagé est remis à zéro : un nouvel appel crée une nouvelle fenêtre.
    void LithaLoader.wrap(deferred().promise);
    await tick(300);
    expect(elements()).toHaveLength(1);
  });

  it("50 chargements (LithaLoader, wrap() simultanés, en échec ou éclair) : rien ne reste", async () => {
    // Bilan des listeners posés sur des cibles globales : document, window et MediaQueryList.
    let globalListeners = 0;
    let mqlListeners = 0;
    const realAdd = EventTarget.prototype.addEventListener;
    const realRemove = EventTarget.prototype.removeEventListener;
    const isGlobal = (t: EventTarget): boolean => t === document || t === window;
    vi.spyOn(EventTarget.prototype, "addEventListener").mockImplementation(function (this: EventTarget, ...args) {
      if (isGlobal(this)) globalListeners++;
      return realAdd.apply(this, args);
    });
    vi.spyOn(EventTarget.prototype, "removeEventListener").mockImplementation(function (this: EventTarget, ...args) {
      if (isGlobal(this)) globalListeners--;
      return realRemove.apply(this, args);
    });
    const realMatchMedia = window.matchMedia.bind(window);
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => {
      const mql = realMatchMedia(query);
      const add = mql.addEventListener.bind(mql);
      const remove = mql.removeEventListener.bind(mql);
      mql.addEventListener = ((...args: Parameters<MediaQueryList["addEventListener"]>) => {
        mqlListeners++;
        add(...args);
      }) as MediaQueryList["addEventListener"];
      mql.removeEventListener = ((...args: Parameters<MediaQueryList["removeEventListener"]>) => {
        mqlListeners--;
        remove(...args);
      }) as MediaQueryList["removeEventListener"];
      return mql;
    });

    for (let i = 0; i < 25; i++) {
      const loader = new LithaLoader({ autoClose: true, readyDuration: 0, minDuration: 0 });
      loader.show();
      await tick(300);
      loader.setProgress(40);
      if (i % 5 === 4) loader.destroy();
      else if (i % 3 === 0) loader.fail();
      else if (i % 3 === 1) loader.close();
      else loader.finish();
      await tick(600);
    }
    for (let g = 0; g < 5; g++) {
      const ops = [0, 1, 2, 3, 4].map((k) => {
        const n = g * 5 + k;
        const op = new Promise((resolve, reject) =>
          setTimeout(() => (n % 6 === 0 ? reject(new Error(`ko ${n}`)) : resolve(n)), n % 7 === 0 ? 5 : 100 + k * 50),
        );
        return LithaLoader.wrap(op, { autoClose: true, waitForClose: k % 2 === 0 }).catch(() => "rejected");
      });
      await tick(4000);
      expect(await Promise.all(ops)).toHaveLength(5);
    }
    await tick(1000);
    expect(elements()).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
    expect(mqlListeners).toBe(0);
    expect(globalListeners).toBe(0);
    expect(types().filter((t) => t === "litha-show").length).toBeGreaterThanOrEqual(25);
    vi.restoreAllMocks();
  });

  it("aucun timer restant après la fermeture", async () => {
    const op = deferred();
    void LithaLoader.wrap(op.promise, { autoClose: true });
    await tick(300);
    op.resolve(1);
    await tick(1600 + 250);
    expect(elements()).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });
});
