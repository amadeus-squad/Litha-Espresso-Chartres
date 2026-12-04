// Rôle : tests du son (F18) avec un AudioContext simulé (happy-dom n'a pas Web Audio) :
// aucun contexte à l'import ni sans `sound`, création à l'affichage seulement, tous les nœuds
// arrêtés et le contexte fermé à la fermeture, au remplacement et au retrait du DOM, silence sans
// erreur si le contexte reste suspendu, pas de broyage avec les mouvements réduits.
// Imports autorisés : vitest et src/.
// Exigences : F18.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// Enregistre <litha-coffee-loader>.
import "../../src/index";

// ---------------------------------------------------------------- AudioContext simulé

const param = (value = 0) => ({
  value,
  setValueAtTime: vi.fn(),
  linearRampToValueAtTime: vi.fn(),
  exponentialRampToValueAtTime: vi.fn(),
  setTargetAtTime: vi.fn(),
  cancelScheduledValues: vi.fn(),
});

class FakeSource {
  started = false;
  stopped = false;
  ended = false;
  type = "sine";
  buffer: unknown = null;
  loop = false;
  frequency = param(440);
  playbackRate = param(1);
  connect = vi.fn();
  start(): void {
    this.started = true;
  }
  stop(at?: number): void {
    // stop(t) programme la fin ; stop() sans argument arrête tout de suite.
    if (at === undefined) this.stopped = true;
  }
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  /** État initial des prochains contextes ; "stuck" : suspendu et resume() ne se règle jamais. */
  static initial: "running" | "stuck" = "running";
  state: AudioContextState = "running";
  currentTime = 0;
  sampleRate = 8000;
  destination = {};
  sources: FakeSource[] = [];
  gains: Array<{ gain: ReturnType<typeof param> }> = [];
  closeCalls = 0;
  constructor() {
    FakeAudioContext.instances.push(this);
    if (FakeAudioContext.initial === "stuck") this.state = "suspended";
  }
  resume(): Promise<void> {
    return this.state === "suspended" ? new Promise(() => {}) : Promise.resolve();
  }
  close(): Promise<void> {
    this.closeCalls++;
    this.state = "closed";
    return Promise.resolve();
  }
  createGain() {
    const g = { gain: param(1), connect: vi.fn() };
    this.gains.push(g);
    return g;
  }
  createBiquadFilter() {
    return { type: "lowpass", frequency: param(), Q: param(), connect: vi.fn() };
  }
  createBuffer(_channels: number, length: number) {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }
  #source(): FakeSource {
    const s = new FakeSource();
    this.sources.push(s);
    return s;
  }
  createOscillator(): FakeSource {
    return this.#source();
  }
  createBufferSource(): FakeSource {
    return this.#source();
  }
}

// ---------------------------------------------------------------- outils

const contexts = (): FakeAudioContext[] => FakeAudioContext.instances;
/** Laisse passer les timers, puis le chargement du module du son (import dynamique). */
const tick = async (ms = 0): Promise<void> => {
  await vi.advanceTimersByTimeAsync(ms);
  await vi.dynamicImportSettled();
  await vi.advanceTimersByTimeAsync(0);
};
let el: HTMLElement & { show(): void; finish(): void; fail(m?: string): void; close(): void };

async function display(attrs: Record<string, string> = {}): Promise<void> {
  el = document.createElement("litha-coffee-loader") as typeof el;
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  document.body.append(el);
  el.show();
  await tick(300);
}

const allStopped = (ctx: FakeAudioContext): boolean => ctx.sources.every((s) => s.stopped);

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "performance", "requestAnimationFrame", "cancelAnimationFrame", "Date"],
  });
  FakeAudioContext.instances = [];
  FakeAudioContext.initial = "running";
  vi.stubGlobal("AudioContext", FakeAudioContext);
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

// L'import ne doit rien créer : le module est réévalué (vi.resetModules) avec un AudioContext
// espion déjà en place.
describe("import et attribut absent", () => {
  it("l'import du paquet ne crée aucun AudioContext", async () => {
    vi.resetModules();
    await import("../../src/index");
    expect(contexts()).toHaveLength(0);
  });

  it("sans `sound` : aucun AudioContext, ni à l'affichage, ni à l'état prêt", async () => {
    await display();
    el.finish();
    await tick(2000);
    expect(contexts()).toHaveLength(0);
  });
});

describe("avec `sound`", () => {
  it("rien avant show-delay ; le contexte est créé à l'affichage, une seule fois", async () => {
    el = document.createElement("litha-coffee-loader") as typeof el;
    el.setAttribute("sound", "");
    document.body.append(el);
    el.show();
    await tick(100);
    expect(contexts()).toHaveLength(0);
    await tick(200);
    expect(contexts()).toHaveLength(1);
    expect(contexts()[0].sources.some((s) => s.started)).toBe(true);
    el.finish();
    await tick(300);
    expect(contexts()).toHaveLength(1);
  });

  it("chargement terminé avant show-delay : aucun contexte", async () => {
    el = document.createElement("litha-coffee-loader") as typeof el;
    el.setAttribute("sound", "");
    document.body.append(el);
    el.show();
    el.finish();
    await tick(3000);
    expect(contexts()).toHaveLength(0);
  });

  it("fermeture après l'état prêt : tous les nœuds arrêtés, contexte fermé", async () => {
    await display({ sound: "", "auto-close": "" });
    el.finish();
    await tick(3000);
    const [ctx] = contexts();
    expect(ctx.sources.length).toBeGreaterThan(0);
    expect(allStopped(ctx)).toBe(true);
    expect(ctx.closeCalls).toBe(1);
  });

  it("close() pendant le chargement et état erreur : tout s'arrête", async () => {
    await display({ sound: "" });
    el.fail();
    await tick();
    el.close();
    await tick(400);
    const [ctx] = contexts();
    expect(allStopped(ctx)).toBe(true);
    expect(ctx.closeCalls).toBe(1);
  });

  it("retrait du DOM en pleine coulée : tout s'arrête, contexte fermé", async () => {
    await display({ sound: "" });
    await tick(1000);
    el.remove();
    // Fondu de 60 ms (≤ 80 ms) puis arrêt de tous les nœuds.
    await tick(80);
    const [ctx] = contexts();
    expect(allStopped(ctx)).toBe(true);
    expect(ctx.closeCalls).toBe(1);
  });

  it("remplacement : l'ancien contexte est fermé, un nouveau est créé", async () => {
    await display({ sound: "" });
    el.finish();
    await tick(300);
    el.show();
    await tick(80);
    expect(contexts()).toHaveLength(2);
    expect(contexts()[0].closeCalls).toBe(1);
    expect(allStopped(contexts()[0])).toBe(true);
    expect(contexts()[1].closeCalls).toBe(0);
    el.remove();
    await tick(80);
    expect(contexts()[1].closeCalls).toBe(1);
  });

  it("contexte suspendu (aucune interaction) : silence, aucune erreur, affichage normal", async () => {
    FakeAudioContext.initial = "stuck";
    const errors = vi.spyOn(console, "error");
    await display({ sound: "", "auto-close": "" });
    expect(el.shadowRoot!.querySelector("dialog")!.dataset.state).toBe("brewing");
    el.finish();
    await tick(3000);
    const [ctx] = contexts();
    expect(ctx.sources).toHaveLength(0);
    expect(ctx.closeCalls).toBe(1);
    expect(errors).not.toHaveBeenCalled();
  });

  it("sans Web Audio (navigateur ancien) : aucun son, aucune erreur", async () => {
    vi.stubGlobal("AudioContext", undefined);
    await display({ sound: "" });
    el.finish();
    await tick(300);
    expect(el.shadowRoot!.querySelector("dialog")!.dataset.state).toBe("ready");
  });

  it("mouvements réduits : pas de broyage (dent de scie), les autres sons restent", async () => {
    const realMatchMedia = window.matchMedia.bind(window);
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => {
      const mql = realMatchMedia(query);
      return query.includes("reduced-motion") ? Object.defineProperty(mql, "matches", { value: true }) : mql;
    });
    await display({ sound: "" });
    el.finish();
    await tick(300);
    const [ctx] = contexts();
    expect(ctx.sources.some((s) => s.type === "sawtooth")).toBe(false);
    expect(ctx.sources.filter((s) => s.started).length).toBeGreaterThan(2);
  });

  it("mouvements normaux : le broyage joue", async () => {
    await display({ sound: "" });
    expect(contexts()[0].sources.some((s) => s.type === "sawtooth")).toBe(true);
  });
});

describe("café qui coule (réaliste) et volume", () => {
  it("fondu d'entrée de 150 ms sur le café qui coule", async () => {
    await display({ sound: "" });
    const [ctx] = contexts();
    // Le gain du café qui coule : rampe linéaire jusqu'à t0 + 0,15 s (t0 = +0,3 s).
    const gains = ctx.gains;
    const ramp = gains.flatMap((g) => g.gain.linearRampToValueAtTime.mock.calls).find(([, t]) => Math.abs((t as number) - 0.45) < 1e-9);
    expect(ramp).toBeDefined();
  });

  it("bulles aléatoires programmées pendant la coulée, plus aucune après l'arrêt", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.9);
    await display({ sound: "" });
    const [ctx] = contexts();
    const before = ctx.sources.length;
    await tick(2000);
    expect(ctx.sources.length).toBeGreaterThan(before);
    el.remove();
    await tick(80);
    const after = ctx.sources.length;
    await tick(2000);
    expect(ctx.sources.length).toBe(after);
  });

  it("volume : gain général = 0,24 × volume (0,5 par défaut → 0,12)", async () => {
    await display({ sound: "" });
    expect(contexts()[0].gains[0]!.gain.value).toBeCloseTo(0.12);
    el.remove();
    await display({ sound: "", volume: "1" });
    expect(contexts()[1].gains[0]!.gain.value).toBeCloseTo(0.24);
  });

  it("le son s'arrête au moment où la fenêtre disparaît : fondu ≤ 80 ms", async () => {
    await display({ sound: "", exit: "instant" });
    el.finish();
    const [ctx] = contexts();
    expect(ctx.closeCalls).toBe(0);
    await tick(80);
    expect(ctx.closeCalls).toBe(1);
    expect(allStopped(ctx)).toBe(true);
  });
});
