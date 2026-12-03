// Rôle : tests de core/drinks.ts (environnement node) : couches et couleurs des boissons
// espresso, long et cappuccino (docs/design.md).
// Imports autorisés : vitest et src/core/.
// Exigences : F16.
import { describe, expect, it } from "vitest";
import { DRINKS, getDrink } from "../../src/core/drinks";

describe("profils des boissons (du bas vers le haut)", () => {
  it("espresso : café + fine couche de crème", () => {
    expect(DRINKS.espresso).toEqual({
      name: "espresso",
      layers: [
        { name: "coffee", cssVar: "--litha-coffee", thickness: "base", light: "#2D0E03", dark: "#A06C4A" },
        { name: "crema", cssVar: "--litha-crema", thickness: "thin", light: "#B5742F", dark: "#E39F54" },
      ],
    });
  });

  it("long : café long + fine couche de crème", () => {
    expect(DRINKS.long).toEqual({
      name: "long",
      layers: [
        { name: "coffee-long", cssVar: "--litha-coffee-long", thickness: "base", light: "#6B3A1E", dark: "#B8845C" },
        { name: "crema", cssVar: "--litha-crema", thickness: "thin", light: "#B5742F", dark: "#E39F54" },
      ],
    });
  });

  it("cappuccino : café + épaisse mousse de lait + fine couche de cacao", () => {
    expect(DRINKS.cappuccino).toEqual({
      name: "cappuccino",
      layers: [
        { name: "coffee", cssVar: "--litha-coffee", thickness: "base", light: "#2D0E03", dark: "#A06C4A" },
        { name: "milk-foam", cssVar: "--litha-milk-foam", thickness: "thick", light: "#F3E6D3", dark: "#F3E6D3" },
        { name: "cocoa", cssVar: "--litha-cocoa", thickness: "thin", light: "#7B4A2A", dark: "#C08A5E" },
      ],
    });
  });

  it("chaque cssVar vaut --litha-<nom> et chaque boisson a une seule couche de base, en bas", () => {
    for (const drink of Object.values(DRINKS)) {
      for (const layer of drink.layers) expect(layer.cssVar).toBe(`--litha-${layer.name}`);
      expect(drink.layers[0]?.thickness).toBe("base");
      expect(drink.layers.filter((l) => l.thickness === "base")).toHaveLength(1);
    }
  });
});

describe("getDrink", () => {
  it("renvoie la boisson demandée, avec repli sur l'espresso", () => {
    expect(getDrink("long")).toBe(DRINKS.long);
    expect(getDrink("cappuccino")).toBe(DRINKS.cappuccino);
    expect(getDrink("latte")).toBe(DRINKS.espresso);
    expect(getDrink(undefined)).toBe(DRINKS.espresso);
  });
});
