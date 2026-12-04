// Rôle : CSS du Shadow DOM : tokens --litha-* (clair/sombre), animations transform/opacity,
// fondu de fermeture, prefers-reduced-motion, media queries responsive, isolation vis-à-vis
// des styles du site hôte.
// Imports autorisés : core/, a11y/, types/ (et les autres fichiers de view/).
// Exigences : F2, F8, F19 (et accessibilité, CLAUDE.md §7).
import { DRINKS } from "../core/drinks";

// Palette de docs/design.md : [nom, clair, sombre]. Valeurs par défaut à ajuster ; le vert
// #005C35 est relevé sur le logo, approximatif et non officiel. Les couleurs des boissons
// viennent de core/drinks.ts pour n'être écrites qu'une fois.
const BASE_TOKENS: ReadonlyArray<readonly [string, string, string]> = [
  ["primary", "#005C35", "#005C35"],
  ["primary-deep", "#003C23", "#003C23"],
  ["primary-hi", "#28825A", "#28825A"],
  ["on-primary", "#FFFFFF", "#FFFFFF"],
  ["ink", "#3A2A22", "#D8C7B3"],
  ["bg", "#F7F0DC", "#221A15"],
  ["text", "#3A2A22", "#F3E9DD"],
  ["muted", "#6B4E3A", "#D2BFAC"],
  ["gold", "#E1BD8F", "#E1BD8F"],
  ["steel", "#968C86", "#968C86"],
  ["glass", "rgb(255 255 255/.27)", "rgb(255 255 255/.1)"],
  ["lcd", "#12241C", "#12241C"],
  ["lcd-text", "#7CE3A9", "#7CE3A9"],
  ["lcd-error", "#F2B35A", "#F2B35A"],
  ["power-light", "#7CE3A9", "#7CE3A9"],
  ["success", "#005C35", "#7CC49A"],
  ["error", "#8F5A1C", "#E0A050"],
  ["focus", "#005C35", "#7CC49A"],
  ["backdrop", "rgb(58 42 34/.45)", "rgb(0 0 0/.6)"],
];

const drinkTokens = (): Array<readonly [string, string, string]> => {
  const seen = new Map<string, readonly [string, string, string]>();
  for (const drink of Object.values(DRINKS)) {
    for (const l of drink.layers) seen.set(l.name, [l.name, l.light, l.dark]);
  }
  return [...seen.values()];
};

const TOKENS = [...BASE_TOKENS, ...drinkTokens()];

/** Tokens avec light-dark() : le thème suit color-scheme (donc prefers-color-scheme par défaut). */
const themed = TOKENS.map(([n, l, d]) => `--litha-${n}:${l === d ? l : `light-dark(${l},${d})`};`).join("");
/** Repli sans light-dark() : valeurs claires uniquement, pour que les couleurs ne disparaissent jamais. */
const lightOnly = TOKENS.map(([n, l]) => `--litha-${n}:${l};`).join("");

// Éléments SVG transformés : transform-box: fill-box et origine explicite (CLAUDE.md §3).
const BOXED = ".shake,.pile,.pe,.pm,.water,.wa1,.wa2,.wb circle,.mid,.glow,.led,.stream,.cup,.drink,.wv path,.cb circle,.spl circle,.shine,.sw,.spill";

export const STYLES = `
:host{display:contents;color-scheme:light dark;${themed}--litha-font:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--litha-font-mono:ui-monospace,"SF Mono",Menlo,Consolas,"DejaVu Sans Mono","Liberation Mono",monospace}
@supports not (color:light-dark(#000,#fff)){:host{${lightOnly}}}

dialog{box-sizing:border-box;width:min(92vw,420px);max-width:none;max-height:calc(100dvh - 24px);margin:auto;padding:12px 16px 20px;border:0;border-radius:20px;background:var(--litha-bg);color:var(--litha-text);font:400 16px/1.4 var(--litha-font);letter-spacing:normal;word-spacing:normal;text-transform:none;text-align:center;text-indent:0;text-shadow:none;white-space:normal;visibility:visible;cursor:auto;direction:ltr;overflow-x:hidden;overflow-y:auto;box-shadow:0 18px 50px rgb(0 0 0/.25);opacity:1;transition:opacity var(--_fade-ms,250ms) ease}
dialog *{box-sizing:border-box}
dialog:focus{outline:none}
dialog::backdrop{background:var(--litha-backdrop);opacity:1;transition:opacity var(--_fade-ms,250ms) ease}
dialog[data-state=closing],dialog[data-state=closing]::backdrop{opacity:0}
@starting-style{dialog[open],dialog[open]::backdrop{opacity:0}}
.sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}

.layout{display:flex;flex-direction:column;align-items:center;gap:4px}
.scene{width:100%;display:flex;justify-content:center}
.machine{display:block;width:100%;height:auto;max-height:min(58dvh,470px);overflow:visible}
.text{display:flex;flex-direction:column;align-items:center;gap:12px;width:100%;min-width:0}
.status{display:grid;place-items:center;width:100%;min-height:76px}
.status>*{grid-area:1/1;margin:0}
.loading{display:flex;align-items:baseline;font-weight:700;font-size:26px;line-height:1.2;transition:opacity .2s}
.dots{display:inline-flex;gap:6px;margin-left:12px}
.dots i{display:block;width:8px;height:8px;border-radius:50%;background:currentColor}
.done{display:flex;flex-direction:column;align-items:center;gap:6px}
.rt,.rs,.err{margin:0;opacity:0}
.rt{font-weight:700;font-size:27px;line-height:1.2;color:var(--litha-success)}
.rs{color:var(--litha-muted)}
.err{max-width:30ch;font-weight:600;color:var(--litha-error);transition:opacity .3s}
[data-final] .loading{opacity:0}
[data-final=error] .err{opacity:1}
.close{min-width:44px;min-height:44px;padding:8px 22px;border:2px solid var(--litha-primary);border-radius:999px;background:var(--litha-primary);color:var(--litha-on-primary);font:600 16px/1.2 var(--litha-font);cursor:pointer}
.close:focus-visible{outline:3px solid var(--litha-focus);outline-offset:3px}
.close[hidden]{display:none}

@media (orientation:landscape) and (max-height:500px){
dialog{padding:12px 16px}
.layout{flex-direction:row;gap:12px}
.scene{flex:0 0 55%}
.machine{max-height:calc(100dvh - 48px)}
.loading{font-size:20px}
.rt{font-size:21px}
.rs,.err{font-size:14px}
.status{min-height:64px}
}

.ol{fill:none;stroke:var(--litha-ink)}
.green{fill:var(--litha-primary)}
.ink{fill:var(--litha-ink)}
.hop{fill:#FDFBF5}
.tank{fill:#EBF4F0}
.key{fill:#E1E8E2}
.steel{fill:var(--litha-steel)}
.lcd{fill:var(--litha-lcd)}
.led-off{fill:#2F4A3C}
.led circle,.glow circle{fill:var(--litha-power-light)}
.hl{fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round}
.hi{stroke:var(--litha-primary-hi);stroke-linecap:round}
.gold{stroke:var(--litha-gold);stroke-width:3;stroke-linecap:round}
.drop{fill:#AAD7F0}
.brand{fill:var(--litha-on-primary);font:700 19px var(--litha-font);text-anchor:middle;dominant-baseline:central}
.lcdt text{fill:var(--litha-lcd-text);font:700 11px var(--litha-font-mono);dominant-baseline:central}
.pct{text-anchor:middle}
.wa1{fill:#8CC8E4;fill-opacity:.92}
.wa2{fill:#64AAD2;fill-opacity:.88}
.wb circle{fill:none;stroke:#EBF8FF;stroke-width:.9;opacity:0}
.gf{fill:var(--litha-glass)}
.gh{fill:none;stroke:#fff;stroke-opacity:.59;stroke-linecap:round}
.stream rect,.spl circle,.spill{fill:var(--litha-coffee)}
.stream path{stroke:#8C5F41;stroke-width:1.2}
.cb circle{fill:none;stroke:#BE8C64;stroke-width:.8;opacity:0}
.shine path{fill:#fff;fill-opacity:.31}
.lbl{font:700 11px var(--litha-font)}
.lbl text{text-anchor:middle}
.l1{fill:#140C06;fill-opacity:.43}
.l2{fill:#FAF5E6;fill-opacity:.78}
.l3{stroke:#FAF5E6;stroke-opacity:.92;stroke-width:1.8;stroke-linejoin:round;paint-order:stroke}
.sw use{fill:none;stroke-linecap:round;stroke-linejoin:round}
.w1{stroke-width:24}
.w2{stroke-width:14;opacity:.55}
.w3{stroke-width:6;opacity:.8}

${BOXED}{transform-box:fill-box;transform-origin:50% 50%}
.cup,.pm,.sw{transform-origin:50% 100%}
.smooth .lvl{transition:transform var(--_fill-ms,300ms) ease-out}
.msg,.led,.spl circle,.shine,.steam,.sw,.cm,.glow,.dr,.spill{opacity:0}
.stream{transform:translateY(-163px)}
.spill{transform:scaleX(.2)}

[data-state=brewing] .shake{animation:l-shk .14s linear .3s infinite alternate}
[data-state=brewing] .pe{animation:l-jig .53s ease-in-out .3s infinite alternate}
[data-state=brewing] .pm{animation:l-swirl 1.25s ease-in-out .3s infinite alternate}
[data-state=brewing] .wa1{animation:l-x .8s linear .3s infinite;--w:-20px}
[data-state=brewing] .wa2{animation:l-x .67s linear .3s infinite;--w:18px}
[data-state=brewing] .wb circle{animation:l-wb 2s linear infinite}
.wv path{animation:l-x 1s linear infinite}
[data-state=brewing] .cb circle,[data-state=finishing] .cb circle,[data-final=ready] .cb circle{animation:l-cb 4s linear infinite}
[data-state=brewing] .mid{transform:translateY(1px);transition:transform 0s .3s}
[data-state=brewing] .led{opacity:1;animation:l-flick .25s steps(1)}
[data-state=brewing] .glow{animation:l-glow .9s ease-in-out infinite alternate}
[data-state=finishing] .led,[data-final] .led{opacity:1}
[data-final] .glow{opacity:.2}
[data-state=brewing] .stream{animation:l-grow .35s ease-in .3s forwards}
[data-state=finishing] .stream,[data-final=error] .stream{transform:none;animation:l-fall .3s ease-in forwards}
[data-state=brewing] .dr{opacity:1;transition:opacity .15s .6s}
[data-state=finishing] .dr,[data-final] .dr{opacity:1}
[data-state=brewing] .spl circle{animation:l-spl .3s linear .65s infinite}
[data-state=brewing] .spl circle:nth-child(2n){animation-name:l-spr}
.spl circle:nth-child(2){animation-delay:.72s}
.spl circle:nth-child(3){animation-delay:.8s}
.spl circle:nth-child(4){animation-delay:.87s}
[data-state=brewing] .dots i,[data-state=finishing] .dots i{animation:l-dot .98s ease-in-out infinite}
.dots i:nth-child(2){animation-delay:.125s}
.dots i:nth-child(3){animation-delay:.25s}
[data-lcd=msg] .msg{opacity:1}
[data-lcd=msg] .pct{opacity:0}
[data-final=ready] .pct{animation:l-blink .4s steps(1) infinite}
[data-final=error] .pct{fill:var(--litha-lcd-error)}

[data-final=ready] .wv{opacity:0;transition:opacity 1s}
[data-final=ready] .cm{opacity:1;transition:opacity 1s}
[data-final=ready] .cup{animation:l-bounce .4s ease-out}
[data-final=ready] .shine{opacity:1;animation:l-shine .5s .05s ease-in-out both}
[data-final=ready] .steam{opacity:1;transition:opacity .5s}
[data-final=ready] .sw{animation:l-steam 2.4s ease-out infinite}
[data-final=ready] .rt{animation:l-pop .55s ease-out both}
[data-final=ready] .rs{animation:l-in .25s .45s ease-out both}
[data-final=error] .spill{opacity:.9;transform:none;transition:transform .6s ease-out,opacity .3s}

@keyframes l-shk{from{transform:translateX(-.45px)}to{transform:translateX(.45px)}}
@keyframes l-jig{from{transform:translate(-.4px,.2px)}to{transform:translate(.4px,-.2px)}}
@keyframes l-swirl{from{transform:translateY(4px) rotate(-4deg)}to{transform:translateY(4px) rotate(4deg)}}
@keyframes l-x{to{transform:translateX(var(--w))}}
@keyframes l-wb{0%{transform:none;opacity:0}15%{opacity:.9}100%{transform:translateY(-87px);opacity:0}}
@keyframes l-cb{0%{transform:none;opacity:0}15%{opacity:1}100%{transform:translateY(-65px);opacity:0}}
@keyframes l-flick{20%,60%{opacity:0}40%,80%{opacity:1}}
@keyframes l-glow{from{transform:scale(.6);opacity:.1}to{transform:none;opacity:.3}}
@keyframes l-grow{to{transform:none}}
@keyframes l-fall{to{transform:translateY(170px)}}
@keyframes l-spl{0%{transform:none;opacity:1}50%{transform:translate(8px,-6px)}100%{transform:translate(13px,0);opacity:0}}
@keyframes l-spr{0%{transform:none;opacity:1}50%{transform:translate(-8px,-6px)}100%{transform:translate(-13px,0);opacity:0}}
@keyframes l-dot{25%{transform:translateY(-4px)}50%{transform:none}}
@keyframes l-blink{50%{opacity:.55}}
@keyframes l-bounce{40%{transform:translateY(-4px)}75%{transform:translateY(1px)}}
@keyframes l-shine{from{transform:none}to{transform:translateX(184px)}}
@keyframes l-steam{0%{transform:translate(0,0) scale(.8);opacity:0}30%{opacity:.85}100%{transform:translate(var(--x),-80px) scale(1.9);opacity:0}}
@keyframes l-pop{from{transform:scale(.52);opacity:0}to{transform:none;opacity:1}}
@keyframes l-in{to{opacity:1}}

@media (prefers-reduced-motion:reduce){
dialog,dialog::backdrop{transition:none}
dialog *{animation:none!important}
.steam,.cb,.wb,.spl,.glow{display:none}
[data-state=brewing] .stream{transform:none}
[data-state=finishing] .stream,[data-final=error] .stream{transform:translateY(170px)}
[data-state=brewing] .led{opacity:1}
[data-final=ready] .rt,[data-final=ready] .rs{opacity:1}
[data-final=error] .spill{transition:none}
}
`;
