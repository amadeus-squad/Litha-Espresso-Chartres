// Rôle : tests de core/messages.ts (environnement node) : textes exacts fr/en de
// docs/design.md, message unique de l'écran LCD, faits RSE et textes de progression.
// Imports autorisés : vitest et src/core/.
// Exigences : F7, F11, F12, F15.
import { describe, expect, it } from "vitest";
import {
  CSR_MESSAGES,
  LCD_CHARS,
  MESSAGES,
  fillingText,
  getCatalog,
  lcdMessage,
  lcdShort,
} from "../../src/core/messages";

const NBSP = " ";

describe("textes exacts (docs/design.md)", () => {
  it("français", () => {
    expect(MESSAGES.fr).toEqual({
      title: "Préparation de votre café",
      brand: "Litha Espresso",
      loading: "Chargement",
      message: "Le café infuse, vos données aussi.",
      messageShort: "Ça infuse…",
      ready: "Bon café ☕",
      readySubtitle: "Prêt à être dégusté",
      readyAnnouncement: "Bon café",
      error: "Oups, le café a débordé… Le chargement a échoué.",
      close: "Fermer",
      lcdReady: "READY",
      lcdError: "ERROR",
    });
  });

  it("anglais", () => {
    expect(MESSAGES.en).toEqual({
      title: "Preparing your coffee",
      brand: "Litha Espresso",
      loading: "Loading",
      message: "The coffee is brewing, and so is your data.",
      messageShort: "Brewing…",
      ready: "Enjoy your coffee ☕",
      readySubtitle: "Ready to enjoy",
      readyAnnouncement: "Enjoy your coffee",
      error: "Oops, the coffee spilled… Loading failed.",
      close: "Close",
      lcdReady: "READY",
      lcdError: "ERROR",
    });
  });

  it("le libellé sous la machine est traduit : « Chargement » / « Loading »", () => {
    expect(MESSAGES.fr.loading).toBe("Chargement");
    expect(MESSAGES.en.loading).toBe("Loading");
  });

  it("l'ellipse est le caractère … (U+2026)", () => {
    expect(MESSAGES.fr.error).toContain("…");
    expect(MESSAGES.en.error).toContain("…");
    expect(MESSAGES.fr.messageShort).toContain("…");
  });

  it("le message par défaut est humoristique : il n'affirme rien sur l'entreprise", () => {
    for (const lang of ["fr", "en"] as const) {
      expect(MESSAGES[lang].message).not.toMatch(/Litha/i);
      expect(Array.from(MESSAGES[lang].messageShort).length).toBeLessThanOrEqual(LCD_CHARS);
    }
  });
});

describe("CSR_MESSAGES : les 4 faits RSE, et seulement eux", () => {
  it("un message par fait, sans chiffre", () => {
    const fr = [/granulés de bois/, /biosourcés/, /rémunère équitablement les producteurs/, /voilier-cargo/];
    const en = [/wood pellets/, /bio-based packaging/, /pays producers fairly/, /cargo sailboat/];
    expect(CSR_MESSAGES.fr).toHaveLength(4);
    expect(CSR_MESSAGES.en).toHaveLength(4);
    CSR_MESSAGES.fr.forEach((m, i) => expect(m).toMatch(fr[i]!));
    CSR_MESSAGES.en.forEach((m, i) => expect(m).toMatch(en[i]!));
    for (const m of [...CSR_MESSAGES.fr, ...CSR_MESSAGES.en]) expect(m).not.toMatch(/\d/);
  });
});

describe("getCatalog", () => {
  it("renvoie la langue demandée, avec repli sur le français", () => {
    expect(getCatalog("en")).toBe(MESSAGES.en);
    expect(getCatalog("fr")).toBe(MESSAGES.fr);
    expect(getCatalog("ar")).toBe(MESSAGES.fr);
    expect(getCatalog(undefined)).toBe(MESSAGES.fr);
  });
});

describe("fillingText (aria-valuetext et paliers)", () => {
  it("français avec espaces insécables", () => {
    expect(fillingText("fr", 60)).toBe(`Remplissage${NBSP}: 60${NBSP}%`);
    expect(fillingText("fr", 25)).toBe(`Remplissage${NBSP}: 25${NBSP}%`);
  });

  it("anglais", () => {
    expect(fillingText("en", 60)).toBe("Filling: 60%");
    expect(fillingText("en", 75)).toBe("Filling: 75%");
  });

  it("arrondit au plus proche et borne dans 0–100", () => {
    expect(fillingText("en", 59.6)).toBe("Filling: 60%");
    expect(fillingText("en", 59.4)).toBe("Filling: 59%");
    expect(fillingText("en", 140)).toBe("Filling: 100%");
    expect(fillingText("en", -3)).toBe("Filling: 0%");
  });

  it("repli sur le français", () => {
    expect(fillingText("de", 50)).toBe(`Remplissage${NBSP}: 50${NBSP}%`);
  });
});

describe("lcdMessage : un seul message, le premier message personnalisé remplace le défaut", () => {
  it("sans message personnalisé : le message par défaut de la langue", () => {
    expect(lcdMessage("fr", [], true)).toBe("Le café infuse, vos données aussi.");
    expect(lcdMessage("en", undefined, true)).toBe("The coffee is brewing, and so is your data.");
  });

  it("le premier message personnalisé non vide, sans espaces autour", () => {
    expect(lcdMessage("fr", ["", 42, "  Vos matchs arrivent  ", "B"], true)).toBe("Vos matchs arrivent");
  });

  it("defaultMessages: false : le message personnalisé, sinon null", () => {
    expect(lcdMessage("fr", ["A"], false)).toBe("A");
    expect(lcdMessage("fr", [], false)).toBeNull();
    expect(lcdMessage("fr", "pas un tableau", false)).toBeNull();
  });
});

describe("lcdShort : version statique (prefers-reduced-motion)", () => {
  it("message par défaut : version courte écrite à la main", () => {
    expect(lcdShort("fr", MESSAGES.fr.message)).toBe("Ça infuse…");
    expect(lcdShort("en", MESSAGES.en.message)).toBe("Brewing…");
  });

  it("message personnalisé : tronqué à 10 caractères avec « … »", () => {
    expect(lcdShort("fr", "Chargement des matchs")).toBe("Chargemen…");
    expect(lcdShort("fr", "Le café de Litha")).toBe("Le café d…");
    expect(lcdShort("fr", "Court")).toBe("Court");
    expect(Array.from(lcdShort("en", "x".repeat(40)))).toHaveLength(LCD_CHARS);
  });
});
