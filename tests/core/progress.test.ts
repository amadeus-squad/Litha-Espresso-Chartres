// Rôle : tests de core/progress.ts (environnement node) : bornage, non-recul par chargement,
// courbe asymptotique, plafond 90 %, passage auto → déterminé sans recul.
// Imports autorisés : vitest et src/core/.
// Exigences : F3, F4, F5, F6.
import { describe, expect, it } from "vitest";
import {
  crossedMilestones,
  displayedLevel,
  finishProgress,
  indeterminateLevel,
  setProgress,
  shouldEmitProgress,
  startProgress,
  type ProgressState,
} from "../../src/core/progress";

const CURVE = { tauMs: 3000, cap: 90 };
const MILESTONES = [25, 50, 75];

/** Applique plusieurs setProgress au même instant et renvoie l'état final. */
function apply(state: ProgressState, values: unknown[], now = 0): ProgressState {
  return values.reduce<ProgressState>((s, v) => setProgress(s, v, now, CURVE).state, state);
}

describe("indeterminateLevel : 90 × (1 − e^(−t/τ))", () => {
  it("vaut 0 à t ≤ 0", () => {
    expect(indeterminateLevel(0, CURVE)).toBe(0);
    expect(indeterminateLevel(-500, CURVE)).toBe(0);
  });

  it("repères exacts", () => {
    expect(indeterminateLevel(3000, CURVE)).toBeCloseTo(56.891, 3);
    expect(indeterminateLevel(5000, CURVE)).toBeCloseTo(73.001, 3);
    expect(indeterminateLevel(6000, CURVE)).toBeCloseTo(77.82, 2);
    expect(indeterminateLevel(9000, CURVE)).toBeCloseTo(85.519, 3);
  });

  it("ne dépasse jamais 90", () => {
    expect(indeterminateLevel(60_000, CURVE)).toBeLessThan(90);
    expect(indeterminateLevel(1e9, CURVE)).toBeLessThanOrEqual(90);
  });

  it("est croissante", () => {
    let prev = -1;
    for (let t = 0; t <= 30_000; t += 250) {
      const v = indeterminateLevel(t, CURVE);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
  });
});

describe("mode déterminé : bornage et valeurs ignorées (F3, F6)", () => {
  const start = () => startProgress("determinate", 0);

  it("démarre à 0", () => {
    expect(displayedLevel(start(), 0, CURVE)).toBe(0);
  });

  it("ramène les valeurs hors bornes dans 0–100", () => {
    expect(displayedLevel(apply(start(), [150]), 0, CURVE)).toBe(100);
    expect(displayedLevel(apply(start(), [Infinity]), 0, CURVE)).toBe(100);
    const negative = setProgress(start(), -20, 0, CURVE);
    expect(negative.accepted).toBe(true);
    expect(displayedLevel(negative.state, 0, CURVE)).toBe(0);
  });

  it.each([NaN, "60", null, undefined, {}, [50]])("ignore une valeur non numérique : %s", (v) => {
    const s = apply(start(), [30]);
    const r = setProgress(s, v, 0, CURVE);
    expect(r).toEqual({ state: s, accepted: false, changed: false, complete: false });
  });

  it("ne recule jamais : une valeur inférieure est ignorée", () => {
    const s = apply(start(), [60]);
    const r = setProgress(s, 40, 0, CURVE);
    expect(r.accepted).toBe(false);
    expect(r.changed).toBe(false);
    expect(displayedLevel(r.state, 0, CURVE)).toBe(60);
  });

  it("une valeur égale est acceptée sans changement", () => {
    const s = apply(start(), [60]);
    const r = setProgress(s, 60, 0, CURVE);
    expect(r.accepted).toBe(true);
    expect(r.changed).toBe(false);
  });

  it("une valeur supérieure est acceptée et change le niveau", () => {
    const r = setProgress(apply(start(), [60]), 60.5, 0, CURVE);
    expect(r).toMatchObject({ accepted: true, changed: true, complete: false });
    expect(displayedLevel(r.state, 0, CURVE)).toBe(60.5);
  });

  it("atteindre 100 signale complete (l'appelant appelle finish())", () => {
    expect(setProgress(start(), 100, 0, CURVE).complete).toBe(true);
    expect(setProgress(start(), 120, 0, CURVE).complete).toBe(true);
    expect(setProgress(start(), 99.9, 0, CURVE).complete).toBe(false);
  });

  it("un nouveau chargement repart de 0", () => {
    const old = apply(start(), [80]);
    expect(displayedLevel(old, 0, CURVE)).toBe(80);
    const fresh = startProgress("determinate", 5000);
    expect(displayedLevel(fresh, 5000, CURVE)).toBe(0);
    expect(setProgress(fresh, 10, 5000, CURVE).accepted).toBe(true);
  });

  it("le temps n'agit pas en mode déterminé", () => {
    const s = apply(start(), [30]);
    expect(displayedLevel(s, 60_000, CURVE)).toBe(30);
  });
});

describe("mode indéterminé (F4)", () => {
  it("suit la courbe et reste sous 90 avant finish()", () => {
    const s = startProgress("indeterminate", 1000);
    expect(displayedLevel(s, 1000, CURVE)).toBe(0);
    expect(displayedLevel(s, 4000, CURVE)).toBeCloseTo(56.891, 3);
    expect(displayedLevel(s, 61_000, CURVE)).toBeLessThan(90);
  });

  it("setProgress est ignoré (choix 1)", () => {
    const s = startProgress("indeterminate", 0);
    const r = setProgress(s, 70, 3000, CURVE);
    expect(r).toEqual({ state: s, accepted: false, changed: false, complete: false });
    expect(setProgress(s, 100, 3000, CURVE).complete).toBe(false);
  });

  it("finishProgress complète à 100", () => {
    const s = finishProgress(startProgress("indeterminate", 0));
    expect(displayedLevel(s, 3000, CURVE)).toBe(100);
  });
});

describe("mode auto (F5)", () => {
  it("est indéterminé avant le premier setProgress()", () => {
    const s = startProgress("auto", 0);
    expect(s.determinate).toBe(false);
    expect(displayedLevel(s, 3000, CURVE)).toBeCloseTo(56.891, 3);
  });

  it("une valeur inférieure au niveau atteint fait passer en déterminé sans recul (choix 2)", () => {
    const r = setProgress(startProgress("auto", 0), 30, 3000, CURVE);
    expect(r.accepted).toBe(false);
    expect(r.state.determinate).toBe(true);
    expect(displayedLevel(r.state, 3000, CURVE)).toBeCloseTo(56.891, 3);
    // la courbe n'agit plus : le niveau reste figé
    expect(displayedLevel(r.state, 9000, CURVE)).toBeCloseTo(56.891, 3);
  });

  it("une valeur supérieure est acceptée, puis la courbe n'agit plus", () => {
    const first = setProgress(startProgress("auto", 0), 70, 3000, CURVE);
    expect(first).toMatchObject({ accepted: true, changed: true });
    expect(displayedLevel(first.state, 9000, CURVE)).toBe(70);
    const second = setProgress(first.state, 60, 9000, CURVE);
    expect(second.accepted).toBe(false);
    expect(displayedLevel(second.state, 9000, CURVE)).toBe(70);
  });

  it("une valeur non numérique ne fait pas changer de mode", () => {
    const s = startProgress("auto", 0);
    const r = setProgress(s, "80", 3000, CURVE);
    expect(r.state).toBe(s);
    expect(r.state.determinate).toBe(false);
  });

  it("le niveau affiché ne recule jamais au passage auto → déterminé", () => {
    let s = startProgress("auto", 0);
    let prev = 0;
    const steps: Array<[number, unknown]> = [
      [1000, undefined],
      [3000, 10],
      [3500, 55],
      [4000, 57],
      [5000, 90],
    ];
    for (const [t, v] of steps) {
      if (v !== undefined) s = setProgress(s, v, t, CURVE).state;
      const level = displayedLevel(s, t, CURVE);
      expect(level).toBeGreaterThanOrEqual(prev);
      prev = level;
    }
    expect(prev).toBe(90);
  });
});

describe("finishProgress", () => {
  it.each(["auto", "determinate", "indeterminate"] as const)("donne 100 en mode %s", (mode) => {
    const s = finishProgress(apply(startProgress(mode, 0), [40]));
    expect(displayedLevel(s, 0, CURVE)).toBe(100);
    expect(s.finished).toBe(true);
  });

  it("setProgress est ignoré après finish()", () => {
    const s = finishProgress(startProgress("determinate", 0));
    expect(setProgress(s, 50, 0, CURVE).accepted).toBe(false);
  });
});

describe("shouldEmitProgress (litha-progress)", () => {
  it("mode déterminé : à chaque changement de valeur", () => {
    expect(shouldEmitProgress(60, 60, true)).toBe(false);
    expect(shouldEmitProgress(60, 60.5, true)).toBe(true);
  });

  it("mode indéterminé ou auto : seulement quand l'entier affiché change", () => {
    expect(shouldEmitProgress(56.2, 56.9, false)).toBe(false);
    expect(shouldEmitProgress(56.9, 57.0, false)).toBe(true);
    expect(shouldEmitProgress(89.99, 100, false)).toBe(true);
  });
});

describe("crossedMilestones (paliers 25 / 50 / 75)", () => {
  it("renvoie les paliers franchis entre deux niveaux", () => {
    expect(crossedMilestones(0, 60, MILESTONES)).toEqual([25, 50]);
    expect(crossedMilestones(50, 50, MILESTONES)).toEqual([]);
    expect(crossedMilestones(74, 100, MILESTONES)).toEqual([75]);
    expect(crossedMilestones(0, 25, MILESTONES)).toEqual([25]);
    expect(crossedMilestones(25, 49, MILESTONES)).toEqual([]);
    expect(crossedMilestones(0, 100, MILESTONES)).toEqual([25, 50, 75]);
  });
});
