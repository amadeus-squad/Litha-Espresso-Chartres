// Rôle : vérifie les règles d'import entre couches (core/ et types/ n'importent rien, etc.)
// et que `dependencies` reste vide dans package.json (environnement node).
// Imports autorisés : vitest et les modules intégrés de Node (fs, path, url).
// Exigences : architecture (CLAUDE.md §2 et §9).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");
const DEMO = join(ROOT, "demo");

type Layer = "core" | "view" | "a11y" | "loader" | "types";

interface ImportRef {
  file: string;
  specifier: string;
  typeOnly: boolean;
}

/** Retire les commentaires bloc et ligne (sans toucher aux chaînes contenant "//"). */
function stripComments(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
}

/** Extrait les imports statiques, les ré-exports et les import() dynamiques. */
function parseImports(code: string, file = "<inline>"): ImportRef[] {
  const src = stripComments(code);
  const refs: ImportRef[] = [];
  const fromRe = /\b(import|export)\s+(type\s+)?([^;'"]*?)\s*from\s*["']([^"']+)["']/g;
  const bareRe = /\bimport\s*["']([^"']+)["']/g;
  const dynRe = /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g;
  for (const m of src.matchAll(fromRe)) {
    refs.push({ file, specifier: m[4]!, typeOnly: Boolean(m[2]) });
  }
  for (const m of src.matchAll(bareRe)) refs.push({ file, specifier: m[1]!, typeOnly: false });
  for (const m of src.matchAll(dynRe)) refs.push({ file, specifier: m[1]!, typeOnly: false });
  return refs;
}

function listFiles(dir: string, exts: string[]): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return listFiles(full, exts);
    return exts.some((e) => name.endsWith(e)) ? [full] : [];
  });
}

function importsOf(file: string): ImportRef[] {
  return parseImports(readFileSync(file, "utf8"), relative(ROOT, file));
}

/** Couche de src/ visée par un import relatif, ou "index" / "external". */
function targetOf(fromFile: string, specifier: string): Layer | "index" | "external" | "outside" {
  if (!specifier.startsWith(".")) return "external";
  const target = resolve(dirname(fromFile), specifier);
  const rel = relative(SRC, target);
  if (rel.startsWith("..")) return "outside";
  const first = rel.split(sep)[0]!;
  if (first === "index" || first === "index.ts") return "index";
  return first as Layer;
}

const RULES: Record<Layer, Layer[]> = {
  core: [],
  types: [],
  a11y: ["types"],
  view: ["view", "core", "a11y", "types"],
  loader: ["loader", "view", "core", "types"],
};

function layerFiles(layer: Layer): string[] {
  return listFiles(join(SRC, layer), [".ts"]);
}

describe("analyseur d'imports (auto-test)", () => {
  it("détecte imports, ré-exports, imports de type, imports nus et dynamiques", () => {
    const code = [
      'import { a } from "./a";',
      'import type { B } from "../types";',
      'export { c } from "./c";',
      'export type { D } from "./d";',
      'import "./side-effect";',
      'const e = await import("./e");',
      "import {\n  f,\n  g,\n} from './fg';",
      '// import { ignored } from "./commentaire";',
      '/* import { ignored2 } from "./bloc"; */',
    ].join("\n");
    expect(parseImports(code).map((r) => [r.specifier, r.typeOnly])).toEqual([
      ["./a", false],
      ["../types", true],
      ["./c", false],
      ["./d", true],
      ["./fg", false],
      ["./side-effect", false],
      ["./e", false],
    ]);
  });

  it("classe les cibles par couche", () => {
    const from = join(SRC, "view", "element.ts");
    expect(targetOf(from, "../core/progress")).toBe("core");
    expect(targetOf(from, "./template")).toBe("view");
    expect(targetOf(from, "../index")).toBe("index");
    expect(targetOf(from, "some-package")).toBe("external");
    expect(targetOf(from, "../../demo/demo")).toBe("outside");
  });
});

describe("règles d'import entre couches (CLAUDE.md §2 et §9)", () => {
  for (const layer of Object.keys(RULES) as Layer[]) {
    it(`${layer}/ n'importe que : ${RULES[layer].join(", ") || "rien"}`, () => {
      const violations = layerFiles(layer)
        .flatMap(importsOf)
        .filter((ref) => {
          const target = targetOf(join(ROOT, ref.file), ref.specifier);
          return !(RULES[layer] as string[]).includes(target);
        })
        .map((ref) => `${ref.file} → ${ref.specifier}`);
      expect(violations).toEqual([]);
    });
  }

  it("a11y/ importe types/ uniquement en type-only", () => {
    const violations = layerFiles("a11y")
      .flatMap(importsOf)
      .filter((ref) => !ref.typeOnly)
      .map((ref) => `${ref.file} → ${ref.specifier}`);
    expect(violations).toEqual([]);
  });

  it("src/index.ts n'importe que des fichiers de src/", () => {
    const violations = importsOf(join(SRC, "index.ts"))
      .filter((ref) => ["external", "outside"].includes(targetOf(join(SRC, "index.ts"), ref.specifier)))
      .map((ref) => `${ref.file} → ${ref.specifier}`);
    expect(violations).toEqual([]);
  });

  it("aucun fichier de src/ n'importe de paquet externe (zéro dépendance d'exécution)", () => {
    const violations = listFiles(SRC, [".ts"])
      .filter((file) => !file.startsWith(join(SRC, "adapters")))
      .flatMap(importsOf)
      .filter((ref) => !ref.specifier.startsWith("."))
      .map((ref) => `${ref.file} → ${ref.specifier}`);
    expect(violations).toEqual([]);
  });

  it("adapters/ n'importe que son framework (peerDependency facultative) et le paquet par son nom", () => {
    const allowed: Record<string, string[]> = {
      "react.ts": ["react"],
      "vue.ts": ["vue"],
      "angular.ts": ["@angular/core"],
    };
    const files = listFiles(join(SRC, "adapters"), [".ts"]);
    expect(files.map((f) => f.split(sep).pop()).sort()).toEqual(Object.keys(allowed).sort());
    const violations = files
      .flatMap(importsOf)
      .filter((ref) => ![...(allowed[ref.file.split(sep).pop()!] ?? []), "@brahimelghalawi/litha-coffee-loader"].includes(ref.specifier))
      .map((ref) => `${ref.file} → ${ref.specifier}`);
    expect(violations).toEqual([]);
  });

  it("demo/ n'importe que src/index.ts", () => {
    const allowed = new Set([join(SRC, "index"), join(SRC, "index.ts")]);
    const violations = listFiles(DEMO, [".ts"])
      .flatMap((file) =>
        importsOf(file).filter((ref) => !allowed.has(resolve(dirname(file), ref.specifier))),
      )
      .map((ref) => `${ref.file} → ${ref.specifier}`);
    expect(violations).toEqual([]);
  });
});

describe("package.json", () => {
  it("n'a aucune dépendance d'exécution", () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
    };
    expect(Object.keys(pkg.dependencies ?? {})).toEqual([]);
  });

  it("frameworks en peerDependencies facultatives uniquement", () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as {
      peerDependencies?: Record<string, string>;
      peerDependenciesMeta?: Record<string, { optional?: boolean }>;
    };
    for (const name of Object.keys(pkg.peerDependencies ?? {})) {
      expect(pkg.peerDependenciesMeta?.[name]?.optional, name).toBe(true);
    }
  });
});
