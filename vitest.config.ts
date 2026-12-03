import { defineConfig } from "vitest/config";

// Deux projets : "dom" (happy-dom) et "node" (sans DOM). jsdom est exclu : il
// n'implémente pas HTMLDialogElement.showModal().
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "dom",
          environment: "happy-dom",
          include: ["tests/view/**/*.test.ts", "tests/loader/**/*.test.ts", "tests/a11y/**/*.test.ts"],
        },
      },
      {
        test: {
          name: "node",
          environment: "node",
          include: ["tests/core/**/*.test.ts", "tests/ssr.test.ts", "tests/architecture.test.ts"],
        },
      },
    ],
  },
});
