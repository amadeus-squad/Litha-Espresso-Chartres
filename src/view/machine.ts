// Rôle : SVG de la machine Litha Espresso et du verre (clipPath statiques, café en
// translateY, vagues, bulles, grains, réservoir d'eau, écran LCD, vapeur), avec viewBox et
// sans taille fixe en pixels.
// Imports autorisés : core/, types/ (et les autres fichiers de view/).
// Exigences : F2, F12, F16, F19.
import type { DrinkProfile, DrinkLayer } from "../core/drinks";

// Géométrie : references/litha-loader-reference.py (espace 480 × 510, S = 3 n'est que
// l'échelle de rendu). Seuls transform et opacity sont animés (styles.ts) ; aucune animation
// ne porte sur un élément qui a un attribut transform (transform-box: fill-box le décalerait).

/** Cadrage : machine, vapeur, couvercle et ombre ; les textes du bas sont en HTML. */
const VIEWBOX = "76 8 328 426";
/** Course de la surface du café : du fond (401) au niveau plein (326). */
const FILL_RANGE = 75;
/** Le tas de grains s'enfonce de 78 unités : vide quand le verre est plein. */
const PILE_RANGE = 78;
/** L'eau baisse de 70 % de sa hauteur (92) : elle s'arrête à 30 %. */
const WATER_RANGE = 64.4;

const r1 = (n: number): number => Math.round(n * 10) / 10;

/** Décalages translateY (unités SVG) du café, du tas de grains et de l'eau pour un niveau 0–100. */
export function levelOffsets(level: number): { drink: number; pile: number; water: number } {
  const p = Math.min(100, Math.max(0, level)) / 100;
  return { drink: r1((1 - p) * FILL_RANGE), pile: r1(p * PILE_RANGE), water: r1(p * WATER_RANGE) };
}

/** Générateur pseudo-aléatoire à graine (mulberry32) : le dessin est identique à chaque rendu. */
function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Surface ondulée (demi-ondes en Bézier quadratiques), fermée vers le bas sur `depth`. */
const wave = (x0: number, y: number, amp: number, len: number, n: number, depth: number): string =>
  `M${r1(x0)} ${y}q${len / 4} ${r1(-2 * amp)} ${len / 2} 0${`t${len / 2} 0`.repeat(2 * n - 1)}v${depth}h${-n * len}z`;

/** Tas de grains : bords et centre séparés (le centre se creuse et tourbillonne pendant la coulée). */
function beans(): string {
  const r = random(7);
  let edge = "";
  let mid = "";
  for (let y = 114, row = 0; y > 41; y -= 6, row++) {
    for (let x = 205 + (row % 2) * 5 + r() * 2; x < 277; x += 9 + r() * 1.5) {
      const bean = `<use href="#lb" transform="translate(${r1(x)} ${r1(y + r() * 3 - 1.5)})rotate(${Math.round(r() * 180)})"/>`;
      if (Math.abs(x - 240) < 18) mid += bean;
      else edge += bean;
    }
  }
  return `<g class="pe">${edge}</g><g class="pm">${mid}</g>`;
}

/** Bulles qui montent : cercles dont la durée et le décalage varient. */
function bubbles(n: number, seed: number, cx: number, spread: number, y: number, rMin: number, rMax: number, durMin: number, durMax: number): string {
  const r = random(seed);
  let out = "";
  for (let i = 0; i < n; i++) {
    const dur = durMin + r() * (durMax - durMin);
    out += `<circle cx="${r1(cx + (r() * 2 - 1) * spread)}" cy="${y}" r="${r1(rMin + r() * (rMax - rMin))}" style="animation-duration:${r1(dur)}s;animation-delay:-${r1(r() * dur)}s"/>`;
  }
  return out;
}

// Chasse (em) des lettres en DejaVu Sans Bold, la police du GIF de référence : sert de repli
// (rendu côté serveur, navigateur sans canvas) et fixe la largeur visée de l'étiquette.
const ADVANCE: Record<string, number> = {
  L: 0.637, i: 0.343, t: 0.478, h: 0.712, a: 0.675, " ": 0.348, E: 0.683, s: 0.595, p: 0.716, r: 0.493, e: 0.678, o: 0.687,
};
const LABEL_SIZE = 11;
const refWidths = (text: string): number[] => Array.from(text, (ch) => (ADVANCE[ch] ?? 0.6) * LABEL_SIZE);

/** Taille de police et largeur de chaque lettre de l'étiquette, en unités SVG. */
export interface LabelMetrics {
  readonly size: number;
  readonly widths: readonly number[];
}

const metricsCache = new Map<string, LabelMetrics | null>();
let measureCanvas: HTMLCanvasElement | null = null;

/**
 * Mesure une fois les vrais glyphes avec la police réellement utilisée (canvas hors écran,
 * créé à la demande dans le navigateur, jamais à l'import), puis ajuste la taille pour que
 * l'étiquette ait la largeur de la référence. Résultat mis en cache ; null sans canvas.
 */
export function measureLabel(text: string, fontFamily: string): LabelMetrics | null {
  const key = `${fontFamily}|${text}`;
  const cached = metricsCache.get(key);
  if (cached !== undefined) return cached;
  let result: LabelMetrics | null = null;
  try {
    if (typeof document !== "undefined") {
      measureCanvas ??= document.createElement("canvas");
      const ctx = measureCanvas.getContext("2d");
      if (ctx) {
        ctx.font = `700 ${LABEL_SIZE}px ${fontFamily}`;
        const measured = Array.from(text, (ch) => ctx.measureText(ch).width);
        const total = measured.reduce((a, b) => a + b, 0);
        if (total > 0) {
          const k = Math.min(1.3, Math.max(0.8, refWidths(text).reduce((a, b) => a + b, 0) / total));
          result = { size: Math.round(LABEL_SIZE * k * 100) / 100, widths: measured.map((w) => w * k) };
        }
      }
    }
  } catch {
    result = null;
  }
  metricsCache.set(key, result);
  return result;
}

/**
 * Étiquette enroulée autour du verre (cylindre de rayon 64) : chaque lettre suit une légère
 * courbe en sourire, se comprime (scaleX ≈ cos φ) et s'assombrit vers les bords. Les
 * transformations sont calculées une fois, à la création du gabarit, jamais par image.
 */
export function cupLabel(text: string, metrics?: LabelMetrics | null): string {
  const radius = 64;
  const widths = metrics?.widths ?? refWidths(text);
  let pos = -widths.reduce((a, b) => a + b, 0) / 2;
  let out = "";
  Array.from(text).forEach((ch, i) => {
    const w = widths[i] ?? 0;
    const phi = (pos + w / 2) / radius;
    pos += w;
    if (ch === " ") return;
    const x = 240 + radius * Math.sin(phi);
    const y = 380 - 6 * (1 - Math.cos(phi));
    const tilt = (Math.atan2(-6 * Math.sin(phi), radius * Math.cos(phi)) * 180) / Math.PI;
    const shade = Math.min(1, Math.abs(phi) / 1.1);
    const sx = Math.max(0.25, Math.cos(phi));
    const fill = `color-mix(in srgb,var(--litha-primary-deep) ${Math.round(shade * 90)}%,var(--litha-primary))`;
    out +=
      // Un seul <text> par lettre (3 <tspan> : ombre, reflet crème, lettre) : 3 fois moins
      // d'éléments texte à mettre en page au premier affichage, rendu identique.
      `<text transform="translate(${r1(x)} ${r1(y)})rotate(${r1(tilt)})scale(${Math.round(sx * 100) / 100} 1)" opacity="${Math.round((1 - 0.35 * shade) * 100) / 100}">` +
      `<tspan class="l1" x=".8" y=".8">${ch}</tspan><tspan class="l2" x="-.5" y="-.5">${ch}</tspan><tspan class="l3" x="0" y="0" style="fill:${fill}">${ch}</tspan></text>`;
  });
  return metrics ? `<g style="font-size:${metrics.size}px">${out}</g>` : out;
}

/** Épaisseur d'une couche (unités SVG) : crème 8, mousse de lait 16, cacao 3. */
const thickness = (l: DrinkLayer): number => (l.thickness === "thick" ? 16 : l.name === "cocoa" ? 3 : 8);
/** Vagues par couche, du haut vers le bas : longueur d'onde, amplitude, durée d'un cycle (s). */
const WAVES: ReadonlyArray<readonly [number, number, number]> = [
  [64, 3, 1.12],
  [52, 2.7, 0.86],
  [58, 2.4, 1],
];

/**
 * Couches de la boisson, du haut vers le bas (chaque couche recouvre la précédente sous sa
 * surface). Deux versions : vagues animées (`.wv`) et surface calme (`.cm`) pour l'état prêt.
 */
export function drinkLayersSvg(profile: DrinkProfile): string {
  let y = 326;
  let waves = "";
  let calm = "";
  [...profile.layers].reverse().forEach((l, i) => {
    const [len, amp, dur] = WAVES[i % WAVES.length] ?? [64, 3, 1];
    const right = i % 2 === 1;
    const n = Math.ceil(124 / len) + 2;
    const fill = `fill:var(${l.cssVar})`;
    waves += `<path style="${fill};--w:${right ? len : -len}px;animation-duration:${dur}s" d="${wave(right ? 178 - len : 178, y, amp, len, n, 100)}"/>`;
    calm += `<path style="${fill}" d="${wave(178 - len, y, 0.8, len, n, 100)}"/>`;
    y += thickness(l);
  });
  return `<g class="wv">${waves}</g><g class="cm">${calm}</g>`;
}

/** Volutes de vapeur : 5 colonnes × 2 phases, dérive latérale alternée. */
function steam(): string {
  let out = "";
  [214, 240, 264, 228, 252].forEach((x, i) => {
    for (let k = 0; k < 2; k++) {
      out += `<g class="sw" style="--x:${i % 2 ? 10 : -6}px;animation-delay:-${r1(i * 0.45 + k * 1.2)}s"><g transform="translate(${x} 306)"><use href="#lwp" class="w1" stroke="url(#lg-t)"/><use href="#lwp" class="w2" stroke="url(#lg-s)"/><use href="#lwp" class="w3" stroke="url(#lg-s)"/></g></g>`;
    }
  });
  return out;
}

/** SVG complet ; `drinkLayers` vient de drinkLayersSvg(), `brand` est écrit sur le verre. */
export function machineSvg(drinkLayers: string, brand: string): string {
  const ticks = [258, 280, 302, 324].map((y) => `M137 ${y}h5`).join("");
  return `<svg part="machine" class="machine" viewBox="${VIEWBOX}" aria-hidden="true" focusable="false">
<defs>
<clipPath id="lc-hop"><rect x="199" y="37" width="82" height="82" rx="10"/></clipPath>
<clipPath id="lc-tank"><rect x="113" y="239" width="30" height="100" rx="8"/></clipPath>
<clipPath id="lc-lcd"><rect x="153" y="161" width="66" height="22" rx="3"/></clipPath>
<clipPath id="lc-cup"><path d="M180.5 312.5H299.5V368a33.5 33.5 0 0 1-33.5 33.5H214a33.5 33.5 0 0 1-33.5-33.5z"/></clipPath>
<clipPath id="lc-str"><rect x="230" y="238" width="20" height="163"/></clipPath>
<linearGradient id="lg-c" gradientUnits="userSpaceOnUse" x1="178" x2="302"><stop offset="0" stop-color="#140A04" stop-opacity=".45"/><stop offset=".15" stop-color="#140A04" stop-opacity=".19"/><stop offset=".3" stop-color="#140A04" stop-opacity=".05"/><stop offset=".5" stop-color="#140A04" stop-opacity="0"/><stop offset=".7" stop-color="#140A04" stop-opacity=".07"/><stop offset=".85" stop-color="#140A04" stop-opacity=".25"/><stop offset="1" stop-color="#140A04" stop-opacity=".55"/></linearGradient>
<linearGradient id="lg-s" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".4" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="lg-t" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#968C86" stop-opacity="0"/><stop offset=".4" stop-color="#968C86" stop-opacity=".22"/><stop offset="1" stop-color="#968C86" stop-opacity="0"/></linearGradient>
<radialGradient id="lg-sh"><stop offset="0" stop-color="#281E14" stop-opacity=".26"/><stop offset="1" stop-color="#281E14" stop-opacity="0"/></radialGradient>
<g id="lb"><ellipse rx="5.5" ry="3.5" fill="#5C361E" stroke="#28180E"/><path d="M-3.3-.2Q0-2.8 3.3-.2" fill="none" stroke="#28180E"/><ellipse cx="-1.2" cy="-1.6" rx="1.2" ry=".9" fill="#AA7850" opacity=".5"/></g>
<path id="lwp" d="M0 0c-8-6 8-12 0-18s8-12 0-18 8-11 0-16"/>
</defs>
<ellipse cx="239" cy="420" rx="172" ry="15" fill="url(#lg-sh)"/>
<g class="shake">
<rect class="hop" x="196" y="34" width="88" height="88" rx="12"/>
<g clip-path="url(#lc-hop)"><g class="pile lvl">${beans()}</g></g>
<rect class="ol" x="196" y="34" width="88" height="88" rx="12" stroke-width="4"/>
<rect class="ink" x="192" y="22" width="96" height="16" rx="6"/><rect class="ink" x="230" y="16" width="20" height="8" rx="3"/>
<path class="hl" d="M205 46v62"/>
</g>
<rect class="green ol" x="100" y="150" width="56" height="262" rx="12" stroke-width="5"/>
<rect class="green ol" x="92" y="404" width="292" height="16" rx="7" stroke-width="4"/>
<path class="hi" d="M104 409h268" stroke-width="2"/>
<ellipse class="spill" cx="318" cy="402.5" rx="34" ry="3.5"/>
<rect class="tank" x="110" y="236" width="36" height="106" rx="8"/>
<g clip-path="url(#lc-tank)"><g class="water lvl"><path class="wa1" d="${wave(110, 245, 1.1, 20, 3, 170)}"/><path class="wa2" d="${wave(92, 248, 1, 18, 5, 170)}"/><g class="wb">${bubbles(9, 3, 128, 9, 337, 1, 2, 1.5, 2.8)}</g></g></g>
<rect class="ol" x="110" y="236" width="36" height="106" rx="8" stroke-width="3"/>
<path class="ol" d="${ticks}" stroke-width="2"/><path class="hl" d="M117 248v78"/>
<path class="drop" d="M128 220l-4 6h8z"/><ellipse class="drop" cx="128" cy="229.5" rx="4" ry="3.5"/>
<g class="shake">
<path class="green ol" d="M100 126a22 22 0 0 1 22-22h218a22 22 0 0 1 22 22v58a22 22 0 0 1-22 22H100z" stroke-width="5"/>
<rect class="green" x="102.6" y="200" width="50.8" height="10"/>
<path class="hi" d="M122 114h218" stroke-width="3"/>
<text class="brand" x="240" y="132"></text>
<path class="gold" d="M116 194h230"/>
<rect class="lcd ol" x="150" y="158" width="72" height="28" rx="5" stroke-width="2"/>
<g clip-path="url(#lc-lcd)" class="lcdt"><text class="pct" x="186" y="172">0%</text><text part="message" class="msg" x="222" y="172"></text></g>
<circle class="key ol" cx="246" cy="172" r="7" stroke-width="2"/><g class="mid"><circle class="key ol" cx="268" cy="172" r="7" stroke-width="2"/></g><circle class="key ol" cx="290" cy="172" r="7" stroke-width="2"/>
<g class="glow"><circle cx="334" cy="172" r="13"/></g>
<circle class="led-off ol" cx="334" cy="172" r="7" stroke-width="3"/><g class="led"><circle class="ol" cx="334" cy="172" r="7" stroke-width="3"/></g>
</g>
<rect class="steel ol" x="204" y="204" width="72" height="14" rx="4" stroke-width="3"/>
<rect class="ink" x="198" y="216" width="84" height="12" rx="5"/><rect class="ink" x="276" y="218" width="48" height="8" rx="4"/><rect class="ink" x="234" y="228" width="12" height="10" rx="2"/>
<g part="glass" class="cup">
<rect class="ol" x="294" y="318" width="36" height="36" rx="15" stroke-width="5"/>
<path class="gf" d="M178 310H302V368a36 36 0 0 1-36 36H214a36 36 0 0 1-36-36z"/>
<g clip-path="url(#lc-str)"><g class="stream"><rect x="237.4" y="238" width="5.2" height="163" rx="2.6"/><path d="M239.2 240v159"/></g></g>
<g clip-path="url(#lc-cup)">
<g class="dr"><g part="coffee" class="drink lvl" style="transform:translateY(${FILL_RANGE}px)"><g class="layers">${drinkLayers}</g>
<rect x="178" y="329" width="124" height="80" fill="url(#lg-c)"/>
<g class="cb">${bubbles(12, 11, 240, 27, 401, 1.2, 2.6, 3, 5)}</g>
<g class="spl"><circle cx="240" cy="326" r="1.7"/><circle cx="240" cy="326" r="1.4"/><circle cx="240" cy="326" r="1.2"/><circle cx="240" cy="326" r="1.6"/></g>
</g></g>
<path class="gh" d="M191.5 325.5v43" stroke-width="7"/><path class="gh" d="M204.5 327.5v29" stroke-width="11" stroke-opacity=".22"/><path class="gh" d="M289.5 328.5v35" stroke-width="5" stroke-opacity=".35"/>
<g class="shine"><path d="M148 310h16l-26 94h-16z"/></g>
</g>
<path class="ol" d="M178 310H302V368a36 36 0 0 1-36 36H214a36 36 0 0 1-36-36z" stroke-width="5"/>
<ellipse class="ol" cx="240" cy="310" rx="64" ry="6" stroke-width="4"/>
<path class="hl" d="M185.5 309.3Q240 304.7 294.5 309.3" stroke-width="2"/>
<g class="lbl">${cupLabel(brand)}</g>
</g>
<g class="steam">${steam()}</g>
</svg>`;
}
