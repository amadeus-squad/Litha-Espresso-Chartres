// Rôle : tests de core/scheduler.ts (environnement node) : machine d'états, show-delay,
// min-duration, ready-duration, fermeture automatique et cas limites.
// Imports autorisés : vitest et src/core/.
// Exigences : F7, F8, F10, F11, F14.
import { describe, expect, it } from "vitest";
import { CLOSE_REASONS, EVENTS } from "../../src/core/constants";
import {
  initialSchedulerState,
  nextDeadline,
  reduce,
  type SchedulerAction,
  type SchedulerConfig,
  type SchedulerEvent,
  type SchedulerState,
} from "../../src/core/scheduler";

const BASE: SchedulerConfig = {
  showDelay: 300,
  minDuration: 1000,
  readyDuration: 1600,
  autoClose: false,
  dismissible: false,
  fadeDuration: 250,
};
const AUTO: SchedulerConfig = { ...BASE, autoClose: true };

interface Logged {
  t: number;
  type: SchedulerEvent["type"];
  detail?: unknown;
  loadId: number;
}

/**
 * Simulateur : avant chaque action à l'instant t, déclenche les échéances (tick) passées,
 * comme le ferait la vue avec ses timers. `until` rejoue les échéances jusqu'à cet instant.
 */
function simulate(
  config: SchedulerConfig,
  steps: Array<[number, SchedulerAction]>,
  until = Infinity,
  from: SchedulerState = initialSchedulerState(),
) {
  let state = from;
  let deadline = nextDeadline(state, config);
  const log: Logged[] = [];
  const step = (t: number, action: SchedulerAction) => {
    const prev = state;
    const result = reduce(state, action, t, config);
    for (const e of result.events) {
      log.push({
        t,
        type: e.type,
        detail: "detail" in e ? e.detail : undefined,
        // Le litha-close appartient au chargement qui se termine.
        loadId: e.type === "litha-close" ? prev.loadId : result.state.loadId,
      });
    }
    state = result.state;
    deadline = result.deadline;
  };
  const flush = (limit: number) => {
    let guard = 0;
    while (deadline !== null && deadline <= limit) {
      step(deadline, { type: "tick" });
      if (++guard > 100) throw new Error("boucle de ticks");
    }
  };
  for (const [t, action] of steps) {
    flush(t);
    step(t, action);
  }
  if (until !== Infinity) flush(until);
  else flush(1e12);
  return { state, log, deadline, types: log.map((e) => e.type) };
}

const show: SchedulerAction = { type: "show" };
const finish: SchedulerAction = { type: "finish" };
const close: SchedulerAction = { type: "close" };
const escape: SchedulerAction = { type: "escape" };
const closeButton: SchedulerAction = { type: "closeButton" };
const fail = (error?: unknown): SchedulerAction => ({ type: "fail", error });

/** Fait passer un état jusqu'au statut voulu, à partir de t = 0. */
function reach(status: SchedulerState["status"], config: SchedulerConfig = BASE): SchedulerState {
  const plans: Record<SchedulerState["status"], Array<[number, SchedulerAction]>> = {
    idle: [],
    pending: [[0, show]],
    brewing: [[0, show], [300, { type: "tick" }]],
    ready: [[0, show], [300, { type: "tick" }], [500, finish]],
    error: [[0, show], [300, { type: "tick" }], [500, fail("x")]],
    closing: [[0, show], [300, { type: "tick" }], [500, finish], [600, closeButton]],
    closed: [[0, show], [300, { type: "tick" }], [500, finish], [600, closeButton], [850, { type: "tick" }]],
  };
  let state = initialSchedulerState();
  for (const [t, a] of plans[status]) state = reduce(state, a, t, config).state;
  expect(state.status).toBe(status);
  return state;
}

/** Vérifie : un litha-show et un litha-close par chargement affiché, jamais deux litha-close. */
function expectInvariant(log: Logged[]) {
  const byLoad = new Map<number, { show: number; close: number }>();
  for (const e of log) {
    const c = byLoad.get(e.loadId) ?? { show: 0, close: 0 };
    if (e.type === "litha-show") c.show++;
    if (e.type === "litha-close") c.close++;
    byLoad.set(e.loadId, c);
  }
  for (const [, c] of byLoad) {
    expect(c.close).toBeLessThanOrEqual(1);
    expect(c.show).toBeLessThanOrEqual(1);
    if (c.show === 1) expect(c.close).toBe(1);
  }
}

describe("état initial", () => {
  it("idle, sans échéance", () => {
    const s = initialSchedulerState();
    expect(s.status).toBe("idle");
    expect(s.loadId).toBe(0);
    expect(nextDeadline(s, BASE)).toBeNull();
  });
});

describe("idle | closed → pending : show()", () => {
  it("depuis idle : pending, nouveau loadId, échéance à show-delay, aucun événement", () => {
    const r = reduce(initialSchedulerState(), show, 1000, BASE);
    expect(r.state.status).toBe("pending");
    expect(r.state.loadId).toBe(1);
    expect(r.events).toEqual([]);
    expect(r.deadline).toBe(1300);
  });

  it("depuis closed : chargement normal avec show-delay et nouveau loadId", () => {
    const closed = reach("closed");
    const r = reduce(closed, show, 5000, BASE);
    expect(r.state.status).toBe("pending");
    expect(r.state.loadId).toBe(closed.loadId + 1);
    expect(r.events).toEqual([]);
    expect(r.deadline).toBe(5300);
  });
});

describe("pending → brewing : show-delay écoulé", () => {
  it("émet litha-show à 300 ms, pas avant", () => {
    const pending = reach("pending");
    expect(reduce(pending, { type: "tick" }, 299, BASE).state.status).toBe("pending");
    const r = reduce(pending, { type: "tick" }, 300, BASE);
    expect(r.state.status).toBe("brewing");
    expect(r.events).toEqual([{ type: "litha-show" }]);
    expect(r.state.visibleAt).toBe(300);
    expect(r.deadline).toBeNull();
  });
});

describe("pending → closed : fin avant show-delay (anti-flash, F10)", () => {
  it("finish() à 299 ms : litha-ready puis litha-close { early }, jamais litha-show", () => {
    const { state, types, log } = simulate(BASE, [[0, show], [299, finish]]);
    expect(state.status).toBe("closed");
    expect(types).toEqual(["litha-ready", "litha-close"]);
    expect(log[1]?.detail).toEqual({ reason: "early" });
  });

  it("fail() à 299 ms : litha-error { error } puis litha-close { early }", () => {
    const err = new Error("réseau");
    const { types, log } = simulate(BASE, [[0, show], [299, fail(err)]]);
    expect(types).toEqual(["litha-error", "litha-close"]);
    expect(log[0]?.detail).toEqual({ error: err });
    expect(log[1]?.detail).toEqual({ reason: "early" });
  });

  it("fail() sans message : detail.error vaut undefined", () => {
    const { log } = simulate(BASE, [[0, show], [100, fail()]]);
    expect(log[0]?.detail).toEqual({ error: undefined });
  });

  it("close() à 100 ms : seulement litha-close { api }", () => {
    const { state, types, log } = simulate(BASE, [[0, show], [100, close]]);
    expect(state.status).toBe("closed");
    expect(types).toEqual(["litha-close"]);
    expect(log[0]?.detail).toEqual({ reason: "api" });
  });

  it("Échap pendant pending est ignoré, même avec dismissible", () => {
    for (const config of [BASE, { ...BASE, dismissible: true }]) {
      const pending = reach("pending", config);
      const r = reduce(pending, escape, 100, config);
      expect(r.state).toBe(pending);
      expect(r.events).toEqual([]);
    }
  });
});

describe("brewing → ready | error", () => {
  it("finish() : litha-ready, état ready", () => {
    const r = reduce(reach("brewing"), finish, 800, BASE);
    expect(r.state.status).toBe("ready");
    expect(r.state.finalAt).toBe(800);
    expect(r.events).toEqual([{ type: "litha-ready" }]);
  });

  it("fail(message) : litha-error { error: message }, état error", () => {
    const r = reduce(reach("brewing"), fail("Oups"), 800, BASE);
    expect(r.state.status).toBe("error");
    expect(r.events).toEqual([{ type: "litha-error", detail: { error: "Oups" } }]);
  });
});

describe("brewing → closing", () => {
  it("close() : fondu immédiat, raison api, litha-close à la fin du fondu", () => {
    const { types, log, state } = simulate(BASE, [[0, show], [500, close]]);
    expect(types).toEqual(["litha-show", "litha-close"]);
    expect(log[1]).toMatchObject({ t: 750, detail: { reason: "api" } });
    expect(state.status).toBe("closed");
  });

  it("close() pendant brewing ne passe pas par l'état prêt", () => {
    const r = reduce(reach("brewing"), close, 500, BASE);
    expect(r.state.status).toBe("closing");
    expect(r.events).toEqual([]);
    expect(r.deadline).toBe(750);
  });

  it("Échap sans dismissible : ignoré", () => {
    const brewing = reach("brewing");
    const r = reduce(brewing, escape, 500, BASE);
    expect(r.state).toBe(brewing);
    expect(r.events).toEqual([]);
  });

  it("Échap avec dismissible : litha-cancel, puis litha-close { cancel }", () => {
    const config = { ...BASE, dismissible: true };
    const { types, log } = simulate(config, [[0, show], [500, escape]]);
    expect(types).toEqual(["litha-show", "litha-cancel", "litha-close"]);
    expect(log[1]?.t).toBe(500);
    expect(log[2]).toMatchObject({ t: 750, detail: { reason: "cancel" } });
  });
});

describe("ready | error → closing : fermeture automatique (F8, F10)", () => {
  it("fermeture à max(visible + min-duration, final + ready-duration) = 2100 ms, litha-close après le fondu (2350 ms)", () => {
    const { log } = simulate(AUTO, [[0, show], [500, finish]]);
    expect(log.map((e) => [e.t, e.type])).toEqual([
      [300, "litha-show"],
      [500, "litha-ready"],
      [2350, "litha-close"],
    ]);
    expect(log[2]?.detail).toEqual({ reason: "auto" });
  });

  it("échéance de fermeture exacte : 2100 ms, puis 3600 ms quand l'état final arrive tard", () => {
    expect(reduce(reach("brewing", AUTO), finish, 500, AUTO).deadline).toBe(2100);
    expect(reduce(reach("brewing", AUTO), finish, 2000, AUTO).deadline).toBe(3600);
  });

  it("min-duration l'emporte quand ready-duration est court : 1300 ms", () => {
    const config = { ...AUTO, readyDuration: 200 };
    expect(reduce(reach("brewing", config), finish, 500, config).deadline).toBe(1300);
  });

  it("s'applique aussi à l'état erreur", () => {
    const { log } = simulate(AUTO, [[0, show], [500, fail("x")]]);
    expect(log.map((e) => e.type)).toEqual(["litha-show", "litha-error", "litha-close"]);
    expect(log[2]).toMatchObject({ t: 2350, detail: { reason: "auto" } });
  });

  it("le tick avant l'échéance ne ferme pas", () => {
    const ready = reduce(reach("brewing", AUTO), finish, 500, AUTO).state;
    expect(reduce(ready, { type: "tick" }, 2099, AUTO).state.status).toBe("ready");
    expect(reduce(ready, { type: "tick" }, 2100, AUTO).state.status).toBe("closing");
  });

  it("avec un fondu nul, closing → closed dans le même tick", () => {
    const config = { ...AUTO, fadeDuration: 0 };
    const ready = reduce(reach("brewing", config), finish, 500, config).state;
    const r = reduce(ready, { type: "tick" }, 2100, config);
    expect(r.state.status).toBe("closed");
    expect(r.events).toEqual([{ type: "litha-close", detail: { reason: "auto" } }]);
  });
});

describe("ready | error sans auto-close", () => {
  it("l'état final reste sans échéance", () => {
    const r = reduce(reach("brewing"), finish, 500, BASE);
    expect(r.deadline).toBeNull();
    expect(reduce(r.state, { type: "tick" }, 1e9, BASE).state.status).toBe("ready");
  });

  it.each([
    ["bouton « Fermer »", closeButton, "user"],
    ["Échap", escape, "user"],
    ["close()", close, "api"],
  ] as const)("%s → closing, raison %s", (_label, action, reason) => {
    for (const from of ["ready", "error"] as const) {
      const r = reduce(reach(from), action, 1000, BASE);
      expect(r.state.status).toBe("closing");
      expect(r.state.closeReason).toBe(reason);
      expect(r.events).toEqual([]);
      expect(r.deadline).toBe(1250);
      const end = reduce(r.state, { type: "tick" }, 1250, BASE);
      expect(end.state.status).toBe("closed");
      expect(end.events).toEqual([{ type: "litha-close", detail: { reason } }]);
    }
  });

  it("fermeture explicite immédiate, même avant min-duration (choix 4)", () => {
    const { log } = simulate(BASE, [[0, show], [400, finish], [450, closeButton]]);
    expect(log[log.length - 1]).toMatchObject({ t: 700, type: "litha-close", detail: { reason: "user" } });
  });
});

describe("closing → closed : fin du fondu", () => {
  it("garde la raison retenue à l'entrée dans closing", () => {
    const closing = reach("closing");
    expect(closing.closeReason).toBe("user");
    const r = reduce(closing, { type: "tick" }, 850, BASE);
    expect(r.state.status).toBe("closed");
    expect(r.events).toEqual([{ type: "litha-close", detail: { reason: "user" } }]);
    expect(r.deadline).toBeNull();
  });
});

describe("show() : ignoré pendant le chargement, remplacement à l'état final (§5.4)", () => {
  it.each(["pending", "brewing"] as const)("ignoré pendant %s", (from) => {
    const s = reach(from);
    const r = reduce(s, show, 400, BASE);
    expect(r.state).toBe(s);
    expect(r.events).toEqual([]);
  });

  it.each(["ready", "error", "closing"] as const)(
    "pendant %s : litha-close { replaced } puis litha-show, nouveau chargement sans show-delay",
    (from) => {
      const s = reach(from);
      const r = reduce(s, show, 700, BASE);
      expect(r.events).toEqual([
        { type: "litha-close", detail: { reason: "replaced" } },
        { type: "litha-show" },
      ]);
      expect(r.state.status).toBe("brewing");
      expect(r.state.loadId).toBe(s.loadId + 1);
      expect(r.state.visibleAt).toBe(700);
      expect(r.state.closeReason).toBeNull();
      expect(r.deadline).toBeNull();
    },
  );

  it("pendant le fondu : le fondu est annulé, aucun litha-close tardif", () => {
    const { log, state } = simulate(BASE, [
      [0, show],
      [500, finish],
      [600, closeButton],
      [700, show],
    ]);
    expect(log.map((e) => [e.t, e.type, e.detail])).toEqual([
      [300, "litha-show", undefined],
      [500, "litha-ready", undefined],
      [700, "litha-close", { reason: "replaced" }],
      [700, "litha-show", undefined],
    ]);
    expect(state.status).toBe("brewing");
  });
});

describe("actions ignorées", () => {
  const cases: Array<[SchedulerState["status"], SchedulerAction]> = [
    ["idle", finish],
    ["idle", fail("x")],
    ["idle", close],
    ["idle", escape],
    ["idle", closeButton],
    ["closed", finish],
    ["closed", fail("x")],
    ["closed", close],
    ["closing", finish],
    ["closing", fail("x")],
    ["closing", close],
    ["closing", escape],
    ["closing", closeButton],
    ["ready", finish],
    ["ready", fail("x")],
    ["error", finish],
    ["error", fail("x")],
    ["pending", closeButton],
    ["brewing", closeButton],
  ];
  it.each(cases)("%s + %o : aucun effet", (from, action) => {
    const s = reach(from);
    const r = reduce(s, action, 700, BASE);
    expect(r.state).toBe(s);
    expect(r.events).toEqual([]);
  });
});

describe("disconnect : retrait du DOM", () => {
  it.each(["idle", "pending", "brewing", "ready", "error", "closing", "closed"] as const)(
    "depuis %s : aucun événement, aucune échéance",
    (from) => {
      const r = reduce(reach(from, AUTO), { type: "disconnect" }, 700, AUTO);
      expect(r.events).toEqual([]);
      expect(r.deadline).toBeNull();
      expect(r.state.status).toBe("closed");
    },
  );

  it("un show() après retrait démarre un chargement normal", () => {
    const gone = reduce(reach("brewing"), { type: "disconnect" }, 500, BASE).state;
    const r = reduce(gone, show, 600, BASE);
    expect(r.state.status).toBe("pending");
    expect(r.deadline).toBe(900);
  });
});

describe("invariant : un litha-show et un litha-close par chargement affiché", () => {
  const scenarios: Array<[string, SchedulerConfig, Array<[number, SchedulerAction]>]> = [
    ["chargement simple auto-close", AUTO, [[0, show], [800, finish]]],
    ["erreur auto-close", AUTO, [[0, show], [800, fail("x")]]],
    ["fin avant show-delay", AUTO, [[0, show], [100, finish]]],
    ["close avant show-delay", BASE, [[0, show], [100, close]]],
    [
      "remplacements en chaîne",
      AUTO,
      [[0, show], [400, finish], [500, show], [600, show], [700, finish], [800, show], [900, fail("y")], [2000, show], [2100, close]],
    ],
    [
      "remplacement pendant le fondu",
      BASE,
      [[0, show], [400, finish], [450, escape], [500, show], [600, finish], [700, closeButton]],
    ],
    ["annulation puis nouveau chargement", { ...BASE, dismissible: true }, [[0, show], [400, escape], [1000, show], [1400, finish], [1500, escape]]],
    ["actions répétées", AUTO, [[0, show], [100, show], [400, show], [500, finish], [510, finish], [520, fail("z")], [530, close], [540, close]]],
  ];

  it.each(scenarios)("%s", (_name, config, steps) => {
    const { log } = simulate(config, steps);
    expectInvariant(log);
    const closes = log.filter((e) => e.type === "litha-close");
    for (const e of closes) {
      expect(CLOSE_REASONS).toContain((e.detail as { reason: string }).reason);
    }
    const eventNames = Object.values(EVENTS) as string[];
    for (const e of log) expect(eventNames).toContain(e.type);
  });

  it("remplacements en chaîne : séquence exacte", () => {
    const { types } = simulate(AUTO, [[0, show], [400, finish], [500, show], [700, finish]]);
    expect(types).toEqual([
      "litha-show",
      "litha-ready",
      "litha-close",
      "litha-show",
      "litha-ready",
      "litha-close",
    ]);
  });
});

describe("sortie instantanée (instant) : disparition sans état prêt ni min-duration", () => {
  const INSTANT: SchedulerConfig = { ...AUTO, instant: true };

  it("finish() pendant brewing : closed tout de suite, litha-ready puis litha-close \"auto\"", () => {
    const r = simulate(INSTANT, [[0, show], [400, finish]], 400);
    expect(r.state.status).toBe("closed");
    expect(r.types).toEqual(["litha-show", "litha-ready", "litha-close"]);
    expect(r.log.slice(-1)[0]).toMatchObject({ t: 400, detail: { reason: "auto" } });
    expect(r.deadline).toBeNull();
  });

  it("aucune durée minimale : fermeture au même instant, même 1 ms après l'affichage", () => {
    const r = simulate(INSTANT, [[0, show], [301, finish]], 301);
    expect(r.log.filter((e) => e.type === "litha-close")[0]?.t).toBe(301);
  });

  it("fail() garde l'état erreur ; finish() avant show-delay reste \"early\"", () => {
    expect(simulate(INSTANT, [[0, show], [400, fail("x")]], 400).state.status).toBe("error");
    const early = simulate(INSTANT, [[0, show], [100, finish]], 100);
    expect(early.log.slice(-1)[0]).toMatchObject({ detail: { reason: "early" } });
  });

  it("invariant respecté", () => {
    expectInvariant(simulate(INSTANT, [[0, show], [400, finish], [500, show], [900, finish]]).log);
  });
});

describe("durées nulles (0 ms acceptés)", () => {
  const ZERO = { ...AUTO, minDuration: 0, readyDuration: 0 };

  it("min-duration et ready-duration à 0 : fermeture dès finish(), litha-close à la fin du fondu", () => {
    const { log } = simulate(ZERO, [[0, show], [500, finish]]);
    expect(log.map((e) => [e.t, e.type])).toEqual([
      [300, "litha-show"],
      [500, "litha-ready"],
      [750, "litha-close"],
    ]);
    expect(log[2]?.detail).toEqual({ reason: "auto" });
  });

  it("ready-duration à 0 seul : min-duration reste respectée (fermeture à 1300 ms)", () => {
    const { log } = simulate({ ...AUTO, readyDuration: 0 }, [[0, show], [400, finish]]);
    expect(log.map((e) => [e.t, e.type])).toEqual([
      [300, "litha-show"],
      [400, "litha-ready"],
      [1550, "litha-close"],
    ]);
  });

  it("min-duration à 0 seul : ready-duration reste respectée (fermeture à 2100 ms)", () => {
    const { log } = simulate({ ...AUTO, minDuration: 0 }, [[0, show], [500, finish]]);
    expect(log.map((e) => [e.t, e.type])).toEqual([
      [300, "litha-show"],
      [500, "litha-ready"],
      [2350, "litha-close"],
    ]);
  });

  it("show-delay à 0 : litha-show tout de suite", () => {
    const { log } = simulate({ ...ZERO, showDelay: 0 }, [[0, show], [100, finish]]);
    expect(log.map((e) => [e.t, e.type])).toEqual([
      [0, "litha-show"],
      [100, "litha-ready"],
      [350, "litha-close"],
    ]);
  });

  it("ready-duration à 0 ferme même sans auto-close (pas d'état prêt affiché)", () => {
    const { log, state } = simulate({ ...BASE, minDuration: 0, readyDuration: 0 }, [[0, show], [500, finish]], 10_000);
    expect(log.map((e) => [e.t, e.type])).toEqual([
      [300, "litha-show"],
      [500, "litha-ready"],
      [750, "litha-close"],
    ]);
    expect(log[2]?.detail).toEqual({ reason: "auto" });
    expect(state.status).toBe("closed");
  });

  it("ready-duration à 0 : le fondu commence dans le même pas que finish() et fail()", () => {
    const shown = simulate({ ...BASE, minDuration: 0, readyDuration: 0 }, [[0, show]], 400).state;
    for (const action of [finish, fail("x")]) {
      const { state, events } = reduce(shown, action, 500, { ...BASE, minDuration: 0, readyDuration: 0 });
      expect(state.status).toBe("closing");
      expect(events).toHaveLength(1); // litha-ready ou litha-error, puis le fondu
    }
  });

  it("sans auto-close, min-duration à 0 seule ne ferme pas la fenêtre", () => {
    const { log, state } = simulate({ ...BASE, minDuration: 0 }, [[0, show], [500, finish]], 10_000);
    expect(log.map((e) => e.type)).toEqual(["litha-show", "litha-ready"]);
    expect(state.status).toBe("ready");
  });

  it("invariant respecté", () => {
    expectInvariant(simulate(ZERO, [[0, show], [400, finish], [500, show], [900, fail("x")]]).log);
  });
});
