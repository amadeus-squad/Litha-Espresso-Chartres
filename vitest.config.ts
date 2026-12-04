import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Les adaptateurs importent le paquet par son nom : il désigne ici les sources.
const alias = { "@brahimelghalawi/litha-coffee-loader": fileURLToPath(new URL("./src/index.ts", import.meta.url)) };

// Deux projets : "dom" (happy-dom) et "node" (sans DOM). jsdom est exclu : il
// n'implémente pas HTMLDialogElement.showModal().
export default defineConfig({
  resolve: { alias },
  test: {
    // Couverture (npm run test:coverage) : sources de la bibliothèque, hors déclarations de types.
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/types/**"],
      reporter: ["text", "text-summary"],
    },
    projects: [
      {
        extends: true,
        test: {
          name: "dom",
          environment: "happy-dom",
          include: ["tests/view/**/*.test.ts", "tests/loader/**/*.test.ts", "tests/a11y/**/*.test.ts", "tests/adapters/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["tests/core/**/*.test.ts", "tests/ssr.test.ts", "tests/architecture.test.ts"],
        },
      },
    ],
  },
});
