// Rôle : contrôle du budget gzip de chaque bundle de dist/ (10 Ko visé, 15 Ko maximum),
// lancé par `npm run size` ; échoue si le maximum est dépassé.
// Imports autorisés : modules intégrés de Node uniquement (fs, path, url, zlib).
// Exigences : budget de taille (CLAUDE.md §2).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const DIST = fileURLToPath(new URL("../dist/", import.meta.url));
const TARGET = 10 * 1024; // 10 Ko visés
const MAX = 15 * 1024; // 15 Ko maximum

const kb = (bytes) => `${(bytes / 1024).toFixed(2)} Ko`;

if (!existsSync(DIST)) {
  console.error("✖ dist/ est introuvable : lancez d'abord `npm run build`.");
  process.exit(1);
}

const files = readdirSync(DIST).filter((f) => f.endsWith(".js")).sort();
if (files.length === 0) {
  console.error("✖ Aucun fichier .js dans dist/.");
  process.exit(1);
}

const rows = files.map((file) => {
  const raw = readFileSync(join(DIST, file));
  const gzip = gzipSync(raw, { level: 9 }).length;
  const status = gzip > MAX ? "✖ > 15 Ko" : gzip > TARGET ? "⚠ > 10 Ko" : "✔";
  return { Fichier: file, Brut: kb(raw.length), Gzip: kb(gzip), Budget: status, gzip };
});

console.table(rows.map(({ gzip, ...row }) => row));

const warned = rows.filter((r) => r.gzip > TARGET && r.gzip <= MAX);
const failed = rows.filter((r) => r.gzip > MAX);
for (const r of warned) console.warn(`⚠ ${r.Fichier} dépasse l'objectif de 10 Ko (${r.Gzip}).`);
if (failed.length > 0) {
  for (const r of failed) console.error(`✖ ${r.Fichier} dépasse le maximum de 15 Ko (${r.Gzip}).`);
  process.exit(1);
}
console.log("✔ Budget gzip respecté (15 Ko maximum par bundle).");
