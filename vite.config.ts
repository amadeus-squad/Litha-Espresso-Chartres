import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const fromRoot = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

// Mode bibliothèque : ESM + IIFE (global LithaCoffeeLoader), minifiés, ES2020, sans polyfill.
// Le serveur de développement sert demo/index.html (root = demo/).
export default defineConfig({
  root: fromRoot("./demo"),
  build: {
    outDir: fromRoot("./dist"),
    emptyOutDir: true,
    target: "es2020",
    minify: true,
    sourcemap: false,
    lib: {
      entry: fromRoot("./src/index.ts"),
      name: "LithaCoffeeLoader",
      formats: ["es", "iife"],
      fileName: (format) =>
        format === "es" ? "litha-coffee-loader.js" : "litha-coffee-loader.iife.js",
    },
  },
});
