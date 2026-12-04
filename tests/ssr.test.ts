// Rôle : vérifie, dans l'environnement node sans DOM, que l'import de src/index.ts ne lève
// aucune erreur (aucun accès à window, document ou customElements à l'import), et que
// LithaLoader et wrap() fonctionnent sans DOM (rien ne s'affiche, l'opération est relayée).
// Imports autorisés : vitest et src/index.ts.
// Exigences : compatibilité SSR (CLAUDE.md §2).
import { describe, expect, it } from "vitest";

describe("SSR", () => {
  it("s'exécute bien sans DOM (window, document, customElements absents)", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");
    expect(typeof customElements).toBe("undefined");
  });

  it("importe src/index.ts sans lever d'erreur", async () => {
    await expect(import("../src/index")).resolves.toBeDefined();
  });

  it("LithaLoader : construction et méthodes sans effet ni erreur côté serveur", async () => {
    const { LithaLoader } = await import("../src/index");
    const loader = new LithaLoader({ lang: "en", autoClose: true });
    expect(() => {
      loader.show();
      loader.setProgress(50);
      loader.finish();
      loader.fail("x");
      loader.close();
      loader.destroy();
    }).not.toThrow();
  });

  it("LithaLoader.wrap : renvoie le résultat ou l'erreur de l'opération, sans fenêtre", async () => {
    const { LithaLoader } = await import("../src/index");
    await expect(LithaLoader.wrap(Promise.resolve(42))).resolves.toBe(42);
    const error = new Error("ko");
    await expect(LithaLoader.wrap(Promise.reject(error), { waitForClose: true })).rejects.toBe(error);
  });
});
