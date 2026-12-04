import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const fromRoot = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

// Adaptateurs React, Vue et Angular : points d'entrée séparés (ESM), construits après le cœur
// (dist/ n'est pas vidé). Le framework et le paquet lui-même restent externes : un adaptateur
// importe le cœur par son nom, il n'en embarque jamais une copie.
export default defineConfig({
  root: fromRoot("."),
  build: {
    outDir: fromRoot("./dist"),
    emptyOutDir: false,
    target: "es2022",
    minify: true,
    sourcemap: false,
    copyPublicDir: false,
    rolldownOptions: {
      external: [/^react($|\/)/, /^vue($|\/)/, /^@angular\//, "@brahimelghalawi/litha-coffee-loader"],
      output: { minify: true },
    },
    lib: {
      entry: {
        react: fromRoot("./src/adapters/react.ts"),
        vue: fromRoot("./src/adapters/vue.ts"),
        angular: fromRoot("./src/adapters/angular.ts"),
      },
      formats: ["es"],
      fileName: (_format, name) => `${name}.js`,
    },
  },
});
