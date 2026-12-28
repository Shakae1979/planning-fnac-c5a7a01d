import { describe, expect, it } from "vitest";
import { findBreakGaps } from "@/lib/coverage";

describe("Alerte de couverture pendant les pauses", () => {
  it("signale le rayon quand son seul vendeur est en pause", () => {
    const gaps = findBreakGaps([
      { role: "technique", start: "09:00", end: "17:00", breakStart: "12:00", breakEnd: "12:30" },
    ]);
    expect(gaps).toEqual([{ role: "technique", ranges: [{ start: 720, end: 750 }] }]);
  });

  it("ne signale rien quand un collègue du rayon reste présent", () => {
    const gaps = findBreakGaps([
      { role: "technique", start: "09:00", end: "17:00", breakStart: "12:00", breakEnd: "13:00" },
      { role: "technique", start: "10:00", end: "18:00", breakStart: "13:00", breakEnd: "14:00" },
    ]);
    expect(gaps).toEqual([]);
  });

  it("signale uniquement le moment où tout le rayon est en pause en même temps", () => {
    const gaps = findBreakGaps([
      { role: "caisse", start: "09:00", end: "17:00", breakStart: "12:00", breakEnd: "13:00" },
      { role: "caisse", start: "09:00", end: "17:00", breakStart: "12:30", breakEnd: "13:30" },
    ]);
    expect(gaps).toEqual([{ role: "caisse", ranges: [{ start: 750, end: 780 }] }]);
  });

  it("ne compte pas un stagiaire comme couverture, ni comme rayon à couvrir", () => {
    const gaps = findBreakGaps([
      { role: "stagiaire", start: "09:00", end: "17:00", breakStart: "12:00", breakEnd: "13:00" },
    ]);
    expect(gaps).toEqual([]);
  });

  it("ignore une pause en dehors des heures d'ouverture", () => {
    const gaps = findBreakGaps(
      [{ role: "stock", start: "07:00", end: "15:00", breakStart: "09:00", breakEnd: "09:30" }],
      { start: 600, end: 1140 },
    );
    expect(gaps).toEqual([]);
  });
});
