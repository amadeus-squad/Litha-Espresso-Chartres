import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const fromRoot = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

// Site de démonstration statique (GitHub Pages) : chemins relatifs (base "./"), sortie dans
// demo-dist/. Le son reste un bloc séparé, chargé seulement s'il est activé.
export default defineConfig({
  root: fromRoot("./demo"),
  base: "./",
  build: {
    outDir: fromRoot("./demo-dist"),
    emptyOutDir: true,
    target: "es2022",
  },
});
