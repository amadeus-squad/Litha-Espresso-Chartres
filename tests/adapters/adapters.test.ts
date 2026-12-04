// Rôle : tests des adaptateurs React, Vue et Angular (happy-dom) : loader détruit au démontage,
// propriétés objet et événements transmis à la balise par le composant React.
// Imports autorisés : vitest, react, react-dom, vue, @angular/core et src/.
// Exigences : intégration dans les frameworks (§11).
import { createEnvironmentInjector, Injector, runInInjectionContext, type EnvironmentInjector } from "@angular/core";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h } from "vue";
import "../../src/index";
import { injectLithaLoader } from "../../src/adapters/angular";
import { LithaCoffeeLoader, useLithaLoader as useReactLoader } from "../../src/adapters/react";
import { isLithaElement, useLithaLoader as useVueLoader } from "../../src/adapters/vue";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const loaders = (): number => document.querySelectorAll("litha-coffee-loader").length;

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("React", () => {
  it("useLithaLoader : même instance à chaque rendu, élément retiré au démontage", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const seen: unknown[] = [];
    function App() {
      const loader = useReactLoader({ showDelay: 0 });
      seen.push(loader);
      return null;
    }
    const root = createRoot(host);
    await act(async () => root.render(createElement(App)));
    await act(async () => root.render(createElement(App)));
    expect(new Set(seen).size).toBe(1);
    await act(async () => (seen[0] as { show(): void }).show());
    expect(loaders()).toBe(1);
    await act(async () => root.unmount());
    expect(loaders()).toBe(0);
  });

  it("<LithaCoffeeLoader> : attributs, propriétés objet et callbacks", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const onShow = vi.fn();
    const root = createRoot(host);
    await act(async () =>
      root.render(
        createElement(LithaCoffeeLoader, {
          autoClose: true,
          showDelay: 0,
          size: "sm",
          lang: "fr",
          messages: ["Un message"],
          texts: { loading: "Un instant" },
          onShow,
        }),
      ),
    );
    const el = host.querySelector("litha-coffee-loader")!;
    expect(el.getAttribute("auto-close")).toBe("");
    expect(el.getAttribute("size")).toBe("sm");
    expect(el.messages).toEqual(["Un message"]);
    expect(el.shadowRoot!.querySelector(".lt")!.textContent).toBe("Un instant");
    await act(async () => {
      el.show();
      await new Promise((r) => setTimeout(r, 10));
    });
    expect(onShow).toHaveBeenCalledOnce();
    await act(async () => root.unmount());
  });
});

describe("Vue", () => {
  it("useLithaLoader : élément retiré au démontage du composant", async () => {
    let loader: { show(): void } | undefined;
    const Comp = defineComponent({
      setup() {
        loader = useVueLoader({ showDelay: 0 });
        return () => h("div");
      },
    });
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(Comp);
    app.mount(host);
    loader!.show();
    expect(loaders()).toBe(1);
    app.unmount();
    expect(loaders()).toBe(0);
    expect(isLithaElement("litha-coffee-loader")).toBe(true);
    expect(isLithaElement("div")).toBe(false);
  });
});

describe("Angular", () => {
  it("injectLithaLoader : élément retiré quand l'injecteur est détruit", () => {
    const injector: EnvironmentInjector = createEnvironmentInjector([], Injector.create({ providers: [] }) as EnvironmentInjector);
    const loader = runInInjectionContext(injector, () => injectLithaLoader({ showDelay: 0 }));
    loader.show();
    expect(loaders()).toBe(1);
    injector.destroy();
    expect(loaders()).toBe(0);
  });
});
