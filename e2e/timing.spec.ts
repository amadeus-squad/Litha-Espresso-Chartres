// Rôle : la fenêtre disparaît exactement quand la page suivante apparaît (exit: "instant") :
// écart entre l'insertion du contenu et le retrait du loader ≤ 1 image (≈ 16 ms), même image.
// Exigences : minutage (sortie instantanée), anti-flash.
import { expect, test } from "@playwright/test";

test("le loader est retiré dans la même image que l'apparition de la page", async ({ page }) => {
  await page.goto("./#/accueil");
  await expect(page.locator("#contenu h1")).toHaveText(/Bienvenue/);

  // Compteur d'images (rAF) et horodatage des deux mutations.
  await page.evaluate(() => {
    const w = window as unknown as Record<string, unknown>;
    let frame = 0;
    const loop = (): void => {
      frame++;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    const log: Record<string, { t: number; frame: number }> = {};
    w.__timing = log;
    document.addEventListener("litha-show", () => (log.show = { t: performance.now(), frame }));
    new MutationObserver((records) => {
      for (const r of records) {
        for (const n of r.removedNodes) {
          if (n.nodeName === "LITHA-COFFEE-LOADER") log.removed = { t: performance.now(), frame };
        }
      }
    }).observe(document.body, { childList: true });
    new MutationObserver(() => {
      if (document.querySelector("#contenu h1")?.textContent === "Menu") log.content ??= { t: performance.now(), frame };
    }).observe(document.querySelector("#contenu")!, { childList: true, subtree: true });
  });

  await page.getByRole("link", { name: "Menu", exact: true }).click();
  await expect(page.locator("#contenu h1")).toHaveText("Menu");
  await expect(page.locator("litha-coffee-loader")).toHaveCount(0);

  const timing = await page.evaluate(() => (window as unknown as { __timing: Record<string, { t: number; frame: number }> }).__timing);
  expect(timing.show, "le loader s'est affiché (requête de 2 s)").toBeDefined();
  const gap = Math.abs(timing.removed!.t - timing.content!.t);
  console.log(`écart contenu / retrait du loader : ${gap.toFixed(2)} ms, images ${timing.content!.frame} / ${timing.removed!.frame}`);
  expect(gap).toBeLessThanOrEqual(16);
  expect(timing.removed!.frame).toBe(timing.content!.frame);
});

test("rien ne s'affiche pour une page plus rapide que show-delay (300 ms)", async ({ page }) => {
  await page.goto("./#/menu");
  await expect(page.locator("#contenu h1")).toHaveText("Menu");
  await page.evaluate(() => {
    (window as unknown as { __shows: number }).__shows = 0;
    document.addEventListener("litha-show", () => (window as unknown as { __shows: number }).__shows++);
  });
  await page.getByRole("link", { name: "Accueil" }).click();
  await expect(page.locator("#contenu h1")).toHaveText(/Bienvenue/);
  expect(await page.evaluate(() => (window as unknown as { __shows: number }).__shows)).toBe(0);
});

test("progression réelle : à 100 %, le loader disparaît immédiatement", async ({ page }) => {
  await page.goto("./#/accueil");
  await expect(page.locator("#contenu h1")).toHaveText(/Bienvenue/);
  const result = await page.evaluate(async () => {
    const el = document.createElement("litha-coffee-loader");
    el.setAttribute("exit", "instant");
    el.setAttribute("mode", "determinate");
    el.setAttribute("show-delay", "0");
    document.body.append(el);
    el.show();
    await new Promise((r) => setTimeout(r, 50));
    const wasOpen = el.shadowRoot!.querySelector("dialog")!.open;
    el.setProgress(60);
    el.setProgress(100);
    return { wasOpen, openAfter: el.shadowRoot!.querySelector("dialog")!.open };
  });
  expect(result).toEqual({ wasOpen: true, openAfter: false });
});
