import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { stripTemplateNewlines } from "./vite.config";

const fromRoot = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

/**
 * Le format IIFE ne découpe pas en blocs : sans ce remplacement, le son y serait inclus. Ici,
 * src/view/sound-loader.ts devient sound-loader.iife.ts, qui charge dist/litha-sound.js (le bloc
 * ESM, sans import) à côté du script, seulement si `sound` est activé.
 */
function remoteSound(): Plugin {
  const local = fromRoot("./src/view/sound-loader.ts");
  const remote = fromRoot("./src/view/sound-loader.iife.ts");
  return {
    name: "litha-remote-sound",
    enforce: "pre",
    async resolveId(source, importer, options) {
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      return resolved?.id === local ? remote : null;
    },
  };
}

// Build IIFE pour CDN (global LithaCoffeeLoader), après le build ESM (dist/ n'est pas vidé).
export default defineConfig({
  plugins: [remoteSound(), stripTemplateNewlines()],
  build: {
    outDir: fromRoot("./dist"),
    emptyOutDir: false,
    target: "es2022",
    minify: true,
    sourcemap: false,
    rolldownOptions: { output: { minify: true } },
    lib: {
      entry: fromRoot("./src/index.ts"),
      name: "LithaCoffeeLoader",
      formats: ["iife"],
      fileName: () => "litha-coffee-loader.iife.js",
    },
  },
});
