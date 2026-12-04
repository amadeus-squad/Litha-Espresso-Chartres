// Rôle : tests de core/constants.ts (environnement node) : valeurs exactes et cohérence
// avec les unions redéclarées localement dans les autres fichiers de core/.
// Imports autorisés : vitest et src/core/.
// Exigences : F4, F10, F12, F13.
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  CLOSE_REASONS,
  DEFAULTS,
  DRINK_NAMES,
  EVENTS,
  FADE_MS,
  INDETERMINATE_CAP,
  LANGS,
  MILESTONES,
  MODES,
  PROGRESS_MAX,
  PROGRESS_MIN,
  STATES,
  TAG_NAME,
  TAU_MS,
} from "../../src/core/constants";
import type { DrinkName } from "../../src/core/drinks";
import type { Lang } from "../../src/core/messages";
import type { ProgressMode } from "../../src/core/progress";
import type { CloseReason, LoaderState, SchedulerEvent } from "../../src/core/scheduler";

describe("constants", () => {
  it("nom de balise", () => {
    expect(TAG_NAME).toBe("litha-coffee-loader");
  });

  it("noms des 6 événements", () => {
    expect(EVENTS).toEqual({
      show: "litha-show",
      progress: "litha-progress",
      ready: "litha-ready",
      error: "litha-error",
      cancel: "litha-cancel",
      close: "litha-close",
    });
  });

  it("6 raisons de fermeture", () => {
    expect(CLOSE_REASONS).toEqual(["auto", "user", "cancel", "api", "replaced", "early"]);
  });

  it("7 états", () => {
    expect(STATES).toEqual(["idle", "pending", "brewing", "ready", "error", "closing", "closed"]);
  });

  it("modes, langues et boissons", () => {
    expect(MODES).toEqual(["auto", "determinate", "indeterminate"]);
    expect(LANGS).toEqual(["fr", "en"]);
    expect(DRINK_NAMES).toEqual(["espresso", "long", "cappuccino"]);
  });

  it("valeurs par défaut des attributs", () => {
    expect(DEFAULTS).toEqual({
      showDelay: 300,
      minDuration: 1000,
      readyDuration: 1600,
      mode: "auto",
      lang: "fr",
      drink: "espresso",
      exit: "ready",
      size: "md",
      backdrop: "none",
      volume: 0.5,
    });
  });

  it("durées et bornes", () => {
    expect(TAU_MS).toBe(3000);
    expect(INDETERMINATE_CAP).toBe(90);
    expect(FADE_MS).toBe(150);
    expect(PROGRESS_MIN).toBe(0);
    expect(PROGRESS_MAX).toBe(100);
  });

  it("paliers d'annonce", () => {
    expect(MILESTONES).toEqual([25, 50, 75]);
  });
});

describe("cohérence des unions redéclarées localement (vérifiée par npm run typecheck)", () => {
  it("états, raisons, événements, modes, langues et boissons", () => {
    expectTypeOf<LoaderState>().toEqualTypeOf<(typeof STATES)[number]>();
    expectTypeOf<CloseReason>().toEqualTypeOf<(typeof CLOSE_REASONS)[number]>();
    expectTypeOf<SchedulerEvent["type"]>().toEqualTypeOf<
      Exclude<(typeof EVENTS)[keyof typeof EVENTS], typeof EVENTS.progress>
    >();
    expectTypeOf<ProgressMode>().toEqualTypeOf<(typeof MODES)[number]>();
    expectTypeOf<Lang>().toEqualTypeOf<(typeof LANGS)[number]>();
    expectTypeOf<DrinkName>().toEqualTypeOf<(typeof DRINK_NAMES)[number]>();
  });
});
