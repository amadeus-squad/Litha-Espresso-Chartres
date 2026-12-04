import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";

/**
 * Après minification, les seuls retours à la ligne restants sont dans les gabarits CSS et SVG
 * (styles.ts, machine.ts, template.ts), où ils ne servent qu'à la lisibilité du source : ils
 * sont retirés du bundle. Le bundle est ensuite vérifié (tests Playwright sur le build IIFE).
 */
export function stripTemplateNewlines(): Plugin {
  return {
    name: "litha-strip-template-newlines",
    apply: "build",
    generateBundle(_options, bundle) {
      for (const chunk of Object.values(bundle)) {
        if (chunk.type === "chunk") chunk.code = chunk.code.replace(/\n/g, "");
      }
    },
  };
}

const fromRoot = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

// Mode bibliothèque : ESM + IIFE (global LithaCoffeeLoader), minifiés, ES2022 (champs privés
// #x natifs, renommés par le minifieur), sans polyfill.
// Le serveur de développement sert demo/index.html (root = demo/).
export default defineConfig({
  root: fromRoot("./demo"),
  plugins: [stripTemplateNewlines()],
  build: {
    outDir: fromRoot("./dist"),
    emptyOutDir: true,
    target: "es2022",
    minify: true,
    sourcemap: false,
    // Vite ne retire pas les espaces du format ES en mode bibliothèque : minification complète
    // demandée à Rolldown pour les deux formats (budget gzip, CLAUDE.md §2).
    // Le son est un bloc séparé à nom stable (dist/litha-sound.js), chargé seulement s'il est activé.
    rolldownOptions: { output: { minify: true, chunkFileNames: "litha-[name].js" } },
    lib: {
      entry: fromRoot("./src/index.ts"),
      name: "LithaCoffeeLoader",
      // Le build IIFE (global LithaCoffeeLoader) a sa propre configuration : vite.iife.config.ts.
      formats: ["es"],
      fileName: () => "litha-coffee-loader.js",
    },
  },
});
