import { describe, expect, it } from "vitest";
import { computeNetHours } from "@/lib/hours";

describe("Pauses saisies manuellement", () => {
  it("déduit une demi-heure, sans la convertir en une heure", () => {
    const hours = computeNetHours({
      lundi_start: "09:00",
      lundi_end: "17:00",
      lundi_break_start: "12:00",
      lundi_break_end: "12:30",
    });
    expect(hours.breaks).toBe(0.5);
    expect(hours.net).toBe(7.5);
  });
});