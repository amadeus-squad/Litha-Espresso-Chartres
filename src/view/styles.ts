// Rôle : CSS du Shadow DOM : tokens --litha-* (clair/sombre), animations transform/opacity,
// fondu de fermeture, prefers-reduced-motion, media queries responsive, isolation vis-à-vis
// des styles du site hôte.
// Imports autorisés : core/, a11y/, types/ (et les autres fichiers de view/).
// Exigences : F2, F8, F19 (et accessibilité, CLAUDE.md §7).
import { DRINKS } from "../core/drinks";

// Palette de docs/design.md : [nom, clair, sombre]. Le vert #2A663C est proche du vert du site
// de Litha Espresso : approximatif, jamais présenté comme officiel. Pas de teinte plus foncée ; des
// teintes claires de ce vert seulement pour de petits reflets. Les couleurs des boissons
// viennent de core/drinks.ts pour n'être écrites qu'une fois.
const BASE_TOKENS: ReadonlyArray<readonly [string, string, string]> = [
  ["green", "#2A663C", "#2A663C"],
  ["primary", "var(--litha-green)", "var(--litha-green)"],
  ["primary-deep", "var(--litha-green)", "var(--litha-green)"],
  ["primary-hi", "#9DB8A5", "#9DB8A5"],
  ["on-primary", "#FFFFFF", "#FFFFFF"],
  ["ink", "#3A2A22", "#D8C7B3"],
  ["bg", "#F7F0DC", "#221A15"],
  ["text", "#3A2A22", "#F3E9DD"],
  ["muted", "#6B4E3A", "#D2BFAC"],
  ["gold", "#E1BD8F", "#E1BD8F"],
  ["steel", "#968C86", "#968C86"],
  ["glass", "rgb(255 255 255/.27)", "rgb(255 255 255/.1)"],
  ["lcd", "#161B18", "#161B18"],
  ["lcd-text", "#D4DED7", "#D4DED7"],
  ["lcd-error", "#F2B35A", "#F2B35A"],
  ["power-light", "#D4DED7", "#D4DED7"],
  ["success", "var(--litha-green)", "#A9BDB0"],
  ["error", "#8F5A1C", "#E0A050"],
  ["focus", "var(--litha-green)", "#A9BDB0"],
  ["backdrop-dim", "rgb(58 42 34/.45)", "rgb(0 0 0/.6)"],
  ["backdrop-blur", "rgb(247 240 220/.35)", "rgb(34 26 21/.4)"],
];

const drinkTokens = (): Array<readonly [string, string, string]> => {
  const seen = new Map<string, readonly [string, string, string]>();
  for (const drink of Object.values(DRINKS)) {
    for (const l of drink.layers) seen.set(l.name, [l.name, l.light, l.dark]);
  }
  return [...seen.values()];
};

const TOKENS = [...BASE_TOKENS, ...drinkTokens()];

/**
 * Valeurs claires d'abord (repli des navigateurs sans light-dark()), puis, si light-dark() est
 * pris en charge, les seuls tokens qui changent en sombre : le thème suit color-scheme (donc
 * prefers-color-scheme par défaut). Chaque valeur n'est écrite qu'une fois.
 */
const lightValues = TOKENS.map(([n, l]) => `--litha-${n}:${l};`).join("");
const themed = TOKENS.filter(([, l, d]) => l !== d)
  .map(([n, l, d]) => `--litha-${n}:light-dark(${l},${d});`)
  .join("");

// Éléments SVG transformés : transform-box: fill-box et origine explicite (CLAUDE.md §3).
const BOXED = ".shake,.pile,.pe,.pm,.water,.wa1,.wa2,.wb circle,.mid,.glow,.led,.stream,.cup,.drink,.wv path,.cb circle,.spl circle,.shine,.sw,.spill";

export const STYLES = `
:host{all:initial;display:contents;color-scheme:light dark;${lightValues}--litha-font:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--litha-font-mono:ui-monospace,Menlo,Consolas,monospace;--litha-size:clamp(120px,18vmin,200px)}
:host([size=sm]){--litha-size:clamp(96px,13vmin,150px)}
:host([size=lg]){--litha-size:clamp(160px,26vmin,280px)}
@supports (color:light-dark(#000,#fff)){:host{${themed}}}

dialog{box-sizing:border-box;width:fit-content;max-width:calc(100vw - 16px);max-height:calc(100dvh - 16px);margin:auto;padding:0;border:0;background:none;color:var(--litha-text);font:400 1rem/1.4 var(--litha-font);text-align:center;direction:ltr;overflow:visible;transition:opacity var(--_fade-ms,250ms) ease}
dialog *{box-sizing:border-box}
dialog:focus{outline:none}
dialog::backdrop{background:var(--litha-backdrop,none);transition:opacity var(--_fade-ms,250ms) ease}
:host([backdrop=dim]) dialog::backdrop{background:var(--litha-backdrop,var(--litha-backdrop-dim))}
:host([backdrop=blur]) dialog::backdrop{background:var(--litha-backdrop-blur);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
dialog[data-state=closing],dialog[data-state=closing]::backdrop{opacity:0}
@starting-style{dialog[open],dialog[open]::backdrop{opacity:0}}
.sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}

.layout{display:flex;flex-direction:column;align-items:center;gap:2px}
.scene{display:flex;justify-content:center}
.machine{display:block;width:var(--litha-size);height:auto;max-height:calc(100dvh - 120px);overflow:visible}
.text{display:flex;flex-direction:column;align-items:center;gap:8px;min-width:0;max-width:min(32ch,100vw - 16px);text-shadow:0 0 2px var(--litha-bg),0 0 6px var(--litha-bg),0 0 12px var(--litha-bg)}
.status{display:grid;place-items:center;min-height:2.9em}
.status>*{grid-area:1/1;margin:0}
.loading{display:flex;align-items:baseline;font-weight:700;font-size:clamp(.95rem,.9rem + .2vw,1rem);line-height:1.2;transition:opacity .2s}
.pc{display:none;margin-left:.4em;font-variant-numeric:tabular-nums}
[data-pct] .pc{display:inline}
.dots{display:inline-flex;gap:.25em;margin-left:.4em}
.dots i{display:block;width:.32em;height:.32em;border-radius:50%;background:currentColor}
.done{display:flex;flex-direction:column;align-items:center;gap:2px}
.rt,.rs,.err{margin:0;opacity:0}
.rt{font-weight:700;font-size:1.1rem;line-height:1.2;color:var(--litha-success)}
.rs{font-size:.9rem;color:var(--litha-muted)}
.err{font-weight:600;font-size:.95rem;color:var(--litha-error);transition:opacity .3s}
[data-final] .loading{opacity:0}
[data-final=error] .err{opacity:1}
.close{min-width:44px;min-height:44px;padding:8px 22px;border:2px solid var(--litha-primary);border-radius:999px;background:var(--litha-primary);color:var(--litha-on-primary);font:600 1rem/1.2 var(--litha-font);text-shadow:none;cursor:pointer}
.close:focus-visible{outline:3px solid var(--litha-focus);outline-offset:3px}
.close[hidden]{display:none}

@media (orientation:landscape) and (max-height:420px){
.layout{flex-direction:row;gap:12px}
.machine{max-height:calc(100dvh - 32px)}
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
.lw{stroke:var(--litha-on-primary);stroke-opacity:.55;stroke-linecap:round}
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
.lbl{font:700 20px var(--litha-font)}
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
[data-hidden] *{animation-play-state:paused!important}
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
@keyframes l-dot{25%{transform:translateY(-.15em)}50%{transform:none}}
@keyframes l-blink{50%{opacity:.55}}
@keyframes l-bounce{40%{transform:translateY(-4px)}75%{transform:translateY(1px)}}
@keyframes l-shine{from{transform:none}to{transform:translateX(184px)}}
@keyframes l-steam{0%{transform:translate(0,0) scale(.8);opacity:0}30%{opacity:.85}100%{transform:translate(var(--x),-80px) scale(1.9);opacity:0}}
@keyframes l-pop{from{transform:scale(.52);opacity:0}to{transform:none;opacity:1}}
@keyframes l-in{to{opacity:1}}

@media (prefers-reduced-motion:reduce){
dialog,dialog::backdrop,dialog *{transition:none!important}
dialog *{animation:none!important}
.steam,.cb,.wb,.spl,.glow,.stream{display:none}
[data-state=brewing] .led{opacity:1}
[data-final=ready] .rt,[data-final=ready] .rs{opacity:1}
}
`;
