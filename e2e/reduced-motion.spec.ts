// Rôle : prefers-reduced-motion : état statique (ni filet ni vapeur), aucune animation en cours,
// pourcentage en texte sous la machine.
// Exigences : accessibilité (mouvements réduits).
import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

test("mouvements réduits : aucun filet, aucune vapeur, aucune animation, pourcentage en texte", async ({ page }) => {
  await page.goto("./#/accueil");
  await expect(page.locator("#contenu h1")).toHaveText(/Bienvenue/);
  await page.getByRole("link", { name: "Commande" }).click();
  const loader = page.locator("litha-coffee-loader");
  await expect(loader).toHaveCount(1);
  await page.waitForFunction(() => document.querySelector("litha-coffee-loader")?.shadowRoot?.querySelector("dialog")?.open === true);
  await page.waitForTimeout(800);
  const state = await page.evaluate(() => {
    const root = document.querySelector("litha-coffee-loader")!.shadowRoot!;
    const display = (sel: string): string => getComputedStyle(root.querySelector(sel)!).display;
    return {
      stream: display(".stream"),
      steam: display(".steam"),
      pc: display(".pc"),
      pcText: root.querySelector(".pc")!.textContent,
      animations: root.getAnimations().filter((a) => a.playState === "running").length,
    };
  });
  expect(state.stream).toBe("none");
  expect(state.steam).toBe("none");
  expect(state.pc).not.toBe("none");
  expect(state.pcText).toMatch(/^\d+\s%$/);
  expect(state.animations).toBe(0);
});
