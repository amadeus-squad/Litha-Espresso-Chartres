import { defineConfig, devices } from "@playwright/test";

// Tests de bout en bout sur la démo construite (vite build + vite preview) : minutage de la
// sortie instantanée, mouvements réduits, accessibilité (axe). Chromium uniquement en local ;
// le comportement natif du <dialog> se vérifie aussi à la main dans Firefox et Safari.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: "http://localhost:4317/", trace: "off" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run build:demo && npm run preview:demo -- --port 4317 --strictPort",
    url: "http://localhost:4317/",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
