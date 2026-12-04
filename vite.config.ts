import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const fromRoot = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

// Mode bibliothèque : ESM + IIFE (global LithaCoffeeLoader), minifiés, ES2022 (champs privés
// #x natifs, renommés par le minifieur), sans polyfill.
// Le serveur de développement sert demo/index.html (root = demo/).
export default defineConfig({
  root: fromRoot("./demo"),
  build: {
    outDir: fromRoot("./dist"),
    emptyOutDir: true,
    target: "es2022",
    minify: true,
    sourcemap: false,
    // Vite ne retire pas les espaces du format ES en mode bibliothèque : minification complète
    // demandée à Rolldown pour les deux formats (budget gzip, CLAUDE.md §2).
    rolldownOptions: { output: { minify: true } },
    lib: {
      entry: fromRoot("./src/index.ts"),
      name: "LithaCoffeeLoader",
      formats: ["es", "iife"],
      fileName: (format) =>
        format === "es" ? "litha-coffee-loader.js" : "litha-coffee-loader.iife.js",
    },
  },
});
