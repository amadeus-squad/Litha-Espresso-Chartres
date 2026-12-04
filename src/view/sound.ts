// Rôle : sons courts synthétisés par la Web Audio API, désactivés par défaut ; l'AudioContext
// est créé à l'affichage seulement si `sound` est présent, jamais à l'import, et fermé au nettoyage.
// Imports autorisés : core/, types/ (et les autres fichiers de view/).
// Exigences : F18.

/** Volume général à `volume` = 1 ; le défaut (0,5) donne 0,12. */
const MASTER = 0.24;
/** Le filet pousse 300 ms après l'allumage du voyant (même minutage que l'animation). */
const POUR_AT = 0.3;
/** Un son ponctuel arrivé trop tard (contexte encore suspendu) est abandonné, jamais rejoué en rafale. */
const LATE_MS = 150;
/** Bulles du filet : programmées par fenêtres de 400 ms tant que le café coule. */
const BUBBLE_WINDOW_MS = 400;
/** Sons d'un chargement, pilotés par la vue ; tous les temps sont relatifs à l'appel. */
export interface LoaderSound {
  /** Démarrage : déclic du voyant, broyage (sauf mouvements réduits), puis café qui coule. */
  start(reduced: boolean): void;
  /** Café prêt : le filet s'éteint, puis le « ding » à deux notes après `delay` secondes. */
  ready(delay: number): void;
  /** Erreur : le filet s'arrête, petit « bloop » grave. */
  error(): void;
  /** Fondu de fermeture (les nœuds restent jusqu'à close()). */
  fade(): void;
  /** Onglet masqué : l'audio est suspendu, puis repris au retour. */
  pause(hidden: boolean): void;
  /** Arrête tous les nœuds et ferme le contexte, après un fondu de `fadeMs` (0 : immédiat). */
  close(fadeMs?: number): void;
}

/**
 * Crée le contexte audio (à l'affichage seulement). Renvoie null sans Web Audio ou si la création
 * échoue. Contexte suspendu (aucune interaction avec la page) : resume() est tenté ; tant qu'il
 * reste suspendu, le loader est silencieux, sans erreur et sans retarder l'affichage.
 */
export function createSound(volume = 0.5): LoaderSound | null {
  if (typeof AudioContext !== "function") return null;
  let ctx: AudioContext;
  try {
    ctx = new AudioContext();
  } catch {
    return null;
  }
  const out = ctx.createGain();
  out.gain.value = MASTER * Math.min(1, Math.max(0, Number.isFinite(volume) ? volume : 0.5));
  out.connect(ctx.destination);
  const sources: AudioScheduledSourceNode[] = [];
  const resumed = ctx.resume().then(
    () => {},
    () => {},
  );
  let closed = false;
  /** Le café coule (entre start() et ready() / error()). */
  let pouring = false;
  let pour: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let bubbleTimer: ReturnType<typeof setTimeout> | undefined;

  /** Joue `fn(t)` dès que le contexte tourne ; abandonné s'il est fermé, suspendu ou en retard. */
  const play = (fn: (t: number) => void, late = LATE_MS): void => {
    const at = performance.now();
    void resumed.then(() => {
      if (!closed && ctx.state === "running" && performance.now() - at <= late) fn(ctx.currentTime);
    });
  };

  /** Nœud de volume relié à `to` : un nœud, ou un AudioParam (modulation). */
  const gain = (value: number, to: AudioNode | AudioParam = out): GainNode => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to as AudioNode);
    return g;
  };

  const filter = (type: BiquadFilterType, frequency: number, q: number, to: AudioNode): BiquadFilterNode => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    f.connect(to);
    return f;
  };

  const run = <T extends AudioScheduledSourceNode>(node: T, to: AudioNode, t: number, end: number): T => {
    node.connect(to);
    node.start(t);
    node.stop(end);
    sources.push(node);
    return node;
  };

  /**
   * Bruit rose de deux secondes (filtre de Paul Kellet), partagé : déclic, café qui coule et
   * modulation lente. Plus doux qu'un bruit blanc, sans le grondement d'un bruit brun.
   */
  const noiseSource = (): AudioBufferSourceNode => {
    if (noise === null) {
      noise = ctx.createBuffer(1, 2 * ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.2;
      }
    }
    const s = ctx.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    return s;
  };

  /** Valeurs aléatoires lentes : le bruit lu très lentement, interpolé (quelques variations par seconde). */
  const slowRandom = (depth: number, to: AudioParam, t: number, end: number): void => {
    const mod = noiseSource();
    mod.playbackRate.value = 1e-4;
    run(mod, gain(depth, to), t, end);
  };

  /** Enveloppe percussive : attaque courte, puis décroissance naturelle (exponentielle). */
  const strike = (g: GainNode, t: number, peak: number, attack: number, decay: number): void => {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  };

  const tone = (frequency: number, t: number, peak: number, decay: number, attack = 0.008): OscillatorNode => {
    const g = gain(0);
    strike(g, t, peak, attack, decay);
    const o = ctx.createOscillator();
    o.frequency.value = frequency;
    return run(o, g, t, t + attack + decay + 0.05);
  };

  /** Bulles (« glouglou ») : balayages sinus courts de ~300 à ~900 Hz, à des instants aléatoires. */
  const bubbles = (): void => {
    bubbleTimer = undefined;
    if (!pouring || closed) return;
    if (ctx.state === "running") {
      const t = ctx.currentTime;
      const count = Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        const at = t + 0.05 + Math.random() * (BUBBLE_WINDOW_MS / 1000);
        const length = 0.04 + Math.random() * 0.05;
        const o = tone(300 * (0.8 + Math.random() * 0.4), at, 0.1 + Math.random() * 0.12, length + 0.05, 0.004);
        o.frequency.exponentialRampToValueAtTime(900 * (0.8 + Math.random() * 0.4), at + length);
      }
    }
    bubbleTimer = setTimeout(bubbles, BUBBLE_WINDOW_MS);
  };

  /** Le café s'arrête de couler en `duration` secondes. */
  const stopPour = (duration: number): void => {
    pouring = false;
    clearTimeout(bubbleTimer);
    bubbleTimer = undefined;
    if (pour === null || closed) return;
    const p = pour.gain;
    const t = ctx.currentTime;
    pour = null;
    p.cancelScheduledValues(t);
    p.setValueAtTime(p.value, t);
    p.setTargetAtTime(0, t, duration / 3);
  };

  const stopAll = (): void => {
    for (const s of sources) {
      try {
        s.stop();
      } catch {
        // Nœud déjà arrêté.
      }
    }
    sources.length = 0;
    ctx.close().catch(() => {});
  };

  return {
    start(reduced) {
      pouring = true;
      play((t) => {
        // 1. Voyant : déclic très court (bruit filtré).
        const click = gain(0);
        strike(click, t, 0.5, 0.002, 0.03);
        run(noiseSource(), filter("highpass", 2200, 0.7, click), t, t + 0.05);

        // 2. Broyage : bourdonnement grave (dent de scie, passe-bas, léger trémolo), 0,6 s.
        if (!reduced) {
          const t0 = t + POUR_AT;
          const env = gain(0);
          env.gain.setValueAtTime(0, t0);
          env.gain.linearRampToValueAtTime(0.55, t0 + 0.06);
          env.gain.setValueAtTime(0.55, t0 + 0.35);
          env.gain.linearRampToValueAtTime(0, t0 + 0.6);
          const trem = gain(0.75, env);
          const saw = ctx.createOscillator();
          saw.type = "sawtooth";
          saw.frequency.value = 62;
          run(saw, filter("lowpass", 380, 0.8, trem), t0, t0 + 0.62);
          const lfo = ctx.createOscillator();
          lfo.frequency.value = 13;
          run(lfo, gain(0.25, trem.gain), t0, t0 + 0.62);
        }
      });

      // 3. Le café coule : bruit rose passe-bande (600–2 500 Hz, centre et volume modulés
      // lentement au hasard), fondu d'entrée de 150 ms, et bulles aléatoires.
      // Contexte repris plus tard (interaction pendant le chargement) : démarre alors, s'il coule encore.
      play((t) => {
        if (!pouring) return;
        const t0 = t + POUR_AT;
        const end = t0 + 1e4;
        pour = gain(0);
        pour.gain.setValueAtTime(0, t0);
        pour.gain.linearRampToValueAtTime(0.6, t0 + 0.15);
        const wobble = gain(0.7, pour);
        const band = filter("bandpass", 1400, 0.8, wobble);
        run(noiseSource(), band, t0, end);
        slowRandom(550, band.frequency, t0, end);
        slowRandom(0.35, wobble.gain, t0, end);
        bubbleTimer = setTimeout(bubbles, Math.max(0, (t0 - ctx.currentTime) * 1000));
      }, Infinity);
    },

    ready(delay) {
      stopPour(0.3);
      // 4. « Ding » à deux notes (sinus), avec la vapeur.
      play((t) => {
        tone(880, t + delay, 0.5, 1.1);
        tone(1318.5, t + delay + 0.14, 0.42, 1.3);
      });
    },

    error() {
      stopPour(0.12);
      play((t) => {
        // 5. « Bloop » : sinus dont la hauteur descend, doux.
        const o = tone(300, t, 0.6, 0.32);
        o.frequency.setValueAtTime(300, t);
        o.frequency.exponentialRampToValueAtTime(95, t + 0.22);
      });
    },

    fade() {
      if (closed) return;
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
    },

    pause(hidden) {
      if (closed) return;
      (hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
    },

    close(fadeMs = 0) {
      if (closed) return;
      stopPour(0.01);
      closed = true;
      if (fadeMs <= 0 || ctx.state !== "running") {
        stopAll();
        return;
      }
      out.gain.cancelScheduledValues(ctx.currentTime);
      out.gain.setTargetAtTime(0, ctx.currentTime, fadeMs / 3000);
      setTimeout(stopAll, fadeMs);
    },
  };
}
