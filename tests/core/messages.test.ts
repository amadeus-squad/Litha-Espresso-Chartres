// Rôle : tests de core/messages.ts (environnement node) : textes exacts fr/en de
// docs/design.md, rotation des messages et textes de progression.
// Imports autorisés : vitest et src/core/.
// Exigences : F7, F11, F12, F15.
import { describe, expect, it } from "vitest";
import {
  MESSAGES,
  buildRotation,
  fillingText,
  getCatalog,
  messageAt,
} from "../../src/core/messages";

const NBSP = " ";

describe("textes exacts (docs/design.md)", () => {
  it("français", () => {
    expect(MESSAGES.fr).toEqual({
      title: "Préparation de votre café",
      brand: "Litha Espresso",
      ready: "Bon café ☕",
      readyAnnouncement: "Bon café",
      error: "Oups, le café a débordé… Le chargement a échoué.",
      close: "Fermer",
      csr: [
        "Litha Espresso torréfie son café aux granulés de bois.",
        "Litha Espresso utilise des emballages biosourcés.",
        "Litha Espresso rémunère équitablement les producteurs.",
        "Le café de Litha Espresso voyage en voilier-cargo.",
      ],
      humor: [
        "On moud les octets, ça arrive…",
        "Le café infuse, vos données aussi.",
        `Patience${NBSP}: un bon espresso ne se presse pas.`,
        "Le temps d'une gorgée, et c'est prêt.",
      ],
    });
  });

  it("anglais", () => {
    expect(MESSAGES.en).toEqual({
      title: "Preparing your coffee",
      brand: "Litha Espresso",
      ready: "Enjoy your coffee ☕",
      readyAnnouncement: "Enjoy your coffee",
      error: "Oops, the coffee spilled… Loading failed.",
      close: "Close",
      csr: [
        "Litha Espresso roasts its coffee with wood pellets.",
        "Litha Espresso uses bio-based packaging.",
        "Litha Espresso pays producers fairly.",
        "Litha Espresso's coffee travels by cargo sailboat.",
      ],
      humor: [
        "Grinding the bytes, almost there…",
        "The coffee is brewing, and so is your data.",
        "Patience: a good espresso can't be rushed.",
        "Just one sip, and it's ready.",
      ],
    });
  });

  it("l'ellipse est le caractère … (U+2026)", () => {
    expect(MESSAGES.fr.error).toContain("…");
    expect(MESSAGES.en.error).toContain("…");
  });

  it("messages RSE : un message par fait, et seulement les 4 faits", () => {
    const facts = [/granulés de bois/, /biosourcés/, /rémunère équitablement les producteurs/, /voilier-cargo/];
    MESSAGES.fr.csr.forEach((m, i) => expect(m).toMatch(facts[i]!));
    const factsEn = [/wood pellets/, /bio-based packaging/, /pays producers fairly/, /cargo sailboat/];
    MESSAGES.en.csr.forEach((m, i) => expect(m).toMatch(factsEn[i]!));
    for (const m of [...MESSAGES.fr.csr, ...MESSAGES.en.csr]) expect(m).not.toMatch(/\d/);
  });

  it("messages humoristiques : n'affirment rien sur l'entreprise", () => {
    for (const m of [...MESSAGES.fr.humor, ...MESSAGES.en.humor]) expect(m).not.toMatch(/Litha/i);
  });

  it("4 + 4 messages par langue", () => {
    for (const lang of ["fr", "en"] as const) {
      expect(MESSAGES[lang].csr).toHaveLength(4);
      expect(MESSAGES[lang].humor).toHaveLength(4);
    }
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

describe("buildRotation : messages personnalisés d'abord, puis RSE / humour alternés", () => {
  it("défauts seuls : RSE, humour, RSE, humour…", () => {
    const { csr, humor } = MESSAGES.fr;
    expect(buildRotation("fr", [], true)).toEqual([
      csr[0], humor[0], csr[1], humor[1], csr[2], humor[2], csr[3], humor[3],
    ]);
  });

  it("messages personnalisés en tête, puis les défauts", () => {
    const rotation = buildRotation("en", ["Loading your matches…", "Almost there"], true);
    expect(rotation.slice(0, 2)).toEqual(["Loading your matches…", "Almost there"]);
    expect(rotation[2]).toBe(MESSAGES.en.csr[0]);
    expect(rotation[3]).toBe(MESSAGES.en.humor[0]);
    expect(rotation).toHaveLength(10);
  });

  it("useDefaults: false ne garde que les messages personnalisés", () => {
    expect(buildRotation("fr", ["A", "B"], false)).toEqual(["A", "B"]);
    expect(buildRotation("fr", [], false)).toEqual([]);
  });

  it("filtre les chaînes vides et les valeurs qui ne sont pas des chaînes, et retire les espaces", () => {
    expect(buildRotation("fr", ["  A  ", "", "   ", 42, null, "B"], false)).toEqual(["A", "B"]);
  });

  it("une valeur qui n'est pas un tableau est ignorée", () => {
    expect(buildRotation("fr", "pas un tableau", false)).toEqual([]);
    expect(buildRotation("fr", undefined, true)).toHaveLength(8);
  });
});

describe("messageAt : rotation toutes les 3000 ms", () => {
  const rotation = ["A", "B", "C"];

  it("change de message toutes les 3000 ms", () => {
    expect(messageAt(rotation, 0, 3000)).toBe("A");
    expect(messageAt(rotation, 2999, 3000)).toBe("A");
    expect(messageAt(rotation, 3000, 3000)).toBe("B");
    expect(messageAt(rotation, 6000, 3000)).toBe("C");
  });

  it("revient au début après le dernier message", () => {
    expect(messageAt(rotation, 9000, 3000)).toBe("A");
    expect(messageAt(rotation, 12_000, 3000)).toBe("B");
  });

  it("temps négatif : premier message ; liste vide : null", () => {
    expect(messageAt(rotation, -100, 3000)).toBe("A");
    expect(messageAt([], 5000, 3000)).toBeNull();
  });
});
