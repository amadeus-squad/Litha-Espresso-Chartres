// Rôle : accessibilité (axe-core) de la démo et de la fenêtre ouverte : aucune violation
// WCAG 2.1 A/AA ; fenêtre modale nommée, page inerte, focus restauré à la fermeture.
// Exigences : F1, accessibilité (CLAUDE.md §7).
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

test("page Paramètres : aucune violation axe", async ({ page }) => {
  await page.goto("./#/parametres");
  await expect(page.locator("#contenu h1")).toHaveText("Paramètres", { timeout: 5000 });
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
});

test("loader ouvert : dialog modal nommé, page inerte, aucune violation axe, focus restauré", async ({ page }) => {
  await page.goto("./#/accueil");
  await expect(page.locator("#contenu h1")).toHaveText(/Bienvenue/);
  const link = page.getByRole("link", { name: "Commande" });
  await link.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Préparation de votre café" });
  await expect(dialog).toBeVisible();
  expect(await dialog.getAttribute("aria-modal")).toBe("true");
  // Page inerte : un lien de la page ne peut plus recevoir le focus.
  const focusable = await page.evaluate(() => {
    const a = document.querySelector<HTMLAnchorElement>('a[data-route="menu"]')!;
    a.focus();
    return document.activeElement === a;
  });
  expect(focusable).toBe(false);
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  await expect(page.locator("#contenu h1")).toHaveText("Commande", { timeout: 6000 });
  await expect(page.locator("litha-coffee-loader")).toHaveCount(0);
});

test("focus restauré à la fermeture sur l'élément qui l'avait", async ({ page }) => {
  await page.goto("./#/accueil");
  await expect(page.locator("#contenu h1")).toHaveText(/Bienvenue/);
  const restored = await page.evaluate(async () => {
    const button = document.querySelector<HTMLButtonElement>("#sound-toggle")!;
    button.focus();
    const el = document.createElement("litha-coffee-loader");
    el.setAttribute("show-delay", "0");
    el.setAttribute("exit", "instant");
    document.body.append(el);
    el.show();
    await new Promise((r) => setTimeout(r, 50));
    const movedIntoDialog = document.activeElement !== button;
    el.finish();
    const back = document.activeElement === button;
    el.remove();
    return { movedIntoDialog, back };
  });
  expect(restored).toEqual({ movedIntoDialog: true, back: true });
});
