// Rôle : vérifie, dans l'environnement node sans DOM, que l'import de src/index.ts ne lève
// aucune erreur (aucun accès à window, document ou customElements à l'import).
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
});
