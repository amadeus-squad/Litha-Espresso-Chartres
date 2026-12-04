// Rôle : adaptateur React fin (point d'entrée séparé « /react ») : hook useLithaLoader() et
// composant <LithaCoffeeLoader> qui transmet les propriétés objet et les événements par ref
// (React < 19 ne les transmet pas aux éléments personnalisés).
// Imports autorisés : react (peerDependency facultative) et le paquet lui-même.
// Exigences : intégration dans les frameworks (§11), sans dépendance ajoutée au cœur.
import { createElement, useEffect, useRef, type DetailedHTMLProps, type HTMLAttributes, type ReactElement } from "react";
import {
  LithaLoader,
  type LithaCloseReason,
  type LithaCoffeeLoaderElement,
  type LithaEventMap,
  type LithaLoaderOptions,
  type LithaTexts,
  type LithaTheme,
} from "@brahimelghalawi/litha-coffee-loader";

/**
 * Props JSX de <litha-coffee-loader> : attributs HTML (kebab-case), propriétés objet et
 * événements `onlitha-*` (transmis directement par React 19 ; avant React 19, passer les
 * propriétés objet et les événements par une ref).
 */
export type LithaCoffeeLoaderJSXProps = DetailedHTMLProps<HTMLAttributes<LithaCoffeeLoaderElement>, LithaCoffeeLoaderElement> & {
  progress?: number | string;
  mode?: LithaLoaderOptions["mode"];
  open?: boolean;
  "show-delay"?: number | string;
  "min-duration"?: number | string;
  "ready-duration"?: number | string;
  "auto-close"?: boolean;
  dismissible?: boolean;
  lang?: LithaLoaderOptions["lang"];
  drink?: LithaLoaderOptions["drink"];
  sound?: boolean;
  volume?: number | string;
  exit?: LithaLoaderOptions["exit"];
  size?: LithaLoaderOptions["size"];
  backdrop?: LithaLoaderOptions["backdrop"];
  "rotate-messages"?: boolean;
  messages?: readonly string[];
  defaultMessages?: boolean;
  theme?: LithaTheme;
  texts?: Partial<LithaTexts>;
} & { [K in keyof LithaEventMap as `on${K}`]?: (event: LithaEventMap[K]) => void };

// Types JSX des balises, activés par `import type {} from "…/react"` (aucun code chargé).
declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "litha-coffee-loader": LithaCoffeeLoaderJSXProps;
      "litha-loader": LithaCoffeeLoaderJSXProps;
    }
  }
}

/**
 * Un LithaLoader lié au composant : créé au premier rendu (avec ces options), détruit au
 * démontage. `track(promise)` ou `LithaLoader.wrap(promise)` l'affichent autour d'une requête.
 */
export function useLithaLoader(options: LithaLoaderOptions = {}): LithaLoader {
  const ref = useRef<LithaLoader | null>(null);
  ref.current ??= new LithaLoader(options);
  const loader = ref.current;
  useEffect(() => () => loader.destroy(), [loader]);
  return loader;
}

/** Propriétés de <LithaCoffeeLoader> : attributs en camelCase, propriétés objet et callbacks. */
export interface LithaCoffeeLoaderProps {
  mode?: LithaLoaderOptions["mode"];
  progress?: number;
  open?: boolean;
  showDelay?: number;
  minDuration?: number;
  readyDuration?: number;
  autoClose?: boolean;
  dismissible?: boolean;
  lang?: LithaLoaderOptions["lang"];
  drink?: LithaLoaderOptions["drink"];
  sound?: boolean;
  volume?: number;
  exit?: LithaLoaderOptions["exit"];
  size?: LithaLoaderOptions["size"];
  backdrop?: LithaLoaderOptions["backdrop"];
  rotateMessages?: boolean;
  messages?: readonly string[];
  theme?: LithaTheme;
  texts?: LithaTexts;
  onShow?: () => void;
  onReady?: () => void;
  onError?: (error: unknown) => void;
  onCancel?: () => void;
  onClose?: (reason: LithaCloseReason) => void;
}

const kebab = (key: string): string => key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
const HANDLERS = [
  ["onShow", "litha-show"],
  ["onReady", "litha-ready"],
  ["onError", "litha-error"],
  ["onCancel", "litha-cancel"],
  ["onClose", "litha-close"],
] as const;

/** Balise <litha-coffee-loader> pilotée par des props React. */
export function LithaCoffeeLoader(props: LithaCoffeeLoaderProps): ReactElement {
  const ref = useRef<LithaCoffeeLoaderElement | null>(null);
  const { messages, theme, texts, onShow, onReady, onError, onCancel, onClose, ...rest } = props;
  const handlers = { onShow, onReady, onError, onCancel, onClose };
  const latest = useRef(handlers);
  latest.current = handlers;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.messages = messages ? [...messages] : [];
    el.theme = theme ?? {};
    el.texts = texts ?? {};
  }, [messages, theme, texts]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const listeners = HANDLERS.map(([prop, type]) => {
      const listener = (event: Event): void => {
        const detail = (event as CustomEvent<{ error?: unknown; reason?: LithaCloseReason } | null>).detail;
        const h = latest.current;
        if (prop === "onError") h.onError?.(detail?.error);
        else if (prop === "onClose") h.onClose?.(detail?.reason ?? "api");
        else h[prop]?.();
      };
      el.addEventListener(type, listener);
      return [type, listener] as const;
    });
    return () => {
      for (const [type, listener] of listeners) el.removeEventListener(type, listener);
    };
  }, []);

  const attributes: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(rest)) {
    if (value === undefined || value === null || value === false) continue;
    attributes[kebab(key)] = value === true ? "" : String(value);
  }
  return createElement("litha-coffee-loader", { ref, ...attributes });
}
