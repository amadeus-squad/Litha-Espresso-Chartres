// Rôle : garde-fous de performance sur le CSS du composant : seules transform et opacity sont
// animées ou en transition (aucune propriété de mise en page ou de peinture), et tout élément
// SVG animé a transform-box: fill-box ; l'hôte coupe tout héritage venant du site.
// Imports autorisés : vitest et src/ (via src/view/).
// Exigences : performance 60 fps (CLAUDE.md §3), critère « Fluidité » (cahier §17).
import { describe, expect, it } from "vitest";
import { STYLES } from "../../src/view/styles";

const ALLOWED = new Set(["transform", "opacity"]);

/** Découpe une liste CSS sur les virgules de premier niveau (hors parenthèses). */
function splitTop(value: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of value) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      out.push(current.trim());
      current = "";
    } else current += ch;
  }
  out.push(current.trim());
  return out;
}

/** Blocs @keyframes : nom → propriétés déclarées dans les images clés. */
function keyframes(css: string): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  const re = /@keyframes\s+([\w-]+)\s*\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(css)) !== null) {
    let depth = 1;
    let i = re.lastIndex;
    while (depth > 0 && i < css.length) {
      if (css[i] === "{") depth++;
      else if (css[i] === "}") depth--;
      i++;
    }
    const body = css.slice(re.lastIndex, i - 1);
    const props = new Set([...body.matchAll(/([a-z-]+)\s*:/g)].map((p) => p[1]!));
    map.set(m[1]!, props);
  }
  return map;
}

describe("CSS : uniquement transform et opacity", () => {
  it("chaque @keyframes n'anime que transform et opacity", () => {
    const frames = keyframes(STYLES);
    expect(frames.size).toBeGreaterThan(10);
    for (const [name, props] of frames) {
      for (const p of props) expect(ALLOWED.has(p), `@keyframes ${name} anime ${p}`).toBe(true);
    }
  });

  it("chaque transition ne porte que sur transform ou opacity", () => {
    const transitions = [...STYLES.matchAll(/(?:^|[;{])\s*transition\s*:\s*([^;}]+)/g)].map((m) => m[1]!.trim());
    expect(transitions.length).toBeGreaterThan(5);
    for (const t of transitions) {
      if (/^none(\s*!important)?$/.test(t)) continue;
      for (const part of splitTop(t)) {
        const prop = part.split(/\s+/)[0]!;
        expect(ALLOWED.has(prop), `transition: ${t}`).toBe(true);
      }
    }
  });

  it("les animations référencent uniquement des @keyframes définies", () => {
    const names = new Set(keyframes(STYLES).keys());
    const used = [...STYLES.matchAll(/animation(?:-name)?\s*:\s*([\w-]+)/g)].map((m) => m[1]!).filter((n) => n !== "none");
    for (const n of used) expect(names.has(n), `@keyframes ${n} absente`).toBe(true);
  });

  it("transform-box: fill-box sur les éléments SVG transformés", () => {
    expect(STYLES).toMatch(/\.shake,[^{]*\.drink[^{]*\{transform-box:fill-box;transform-origin:50% 50%\}/);
  });
});

describe("isolation vis-à-vis du site hôte", () => {
  it("l'hôte remet à zéro toutes les propriétés héritées (fill, stroke, letter-spacing…)", () => {
    // Sans cela, un « body { stroke: blue } » du site redessine les contours de la machine.
    expect(STYLES).toMatch(/:host\{all:initial;display:contents;color-scheme:light dark;/);
  });

  it("valeurs claires par défaut, light-dark() seulement pour les tokens qui changent", () => {
    expect(STYLES).toMatch(/@supports \(color:light-dark\(#000,#fff\)\)\{:host\{--litha-ink:light-dark\(/);
    const supports = STYLES.slice(STYLES.indexOf("@supports"), STYLES.indexOf("}", STYLES.indexOf("@supports")));
    expect(supports).not.toContain("--litha-primary:");
  });
});
