// Couverture des rayons pendant les pauses (heures de table).
import { toMin } from "@/lib/day-roles";

export interface CoveragePerson {
  role: string;
  start: string; // HH:MM
  end: string; // HH:MM
  breakStart?: string | null;
  breakEnd?: string | null;
}

export interface BreakGap {
  role: string;
  ranges: { start: number; end: number }[]; // minutes depuis minuit
}

const STEP = 15;

/**
 * Créneaux où un rayon a bien du personnel planifié, mais où tout ce personnel est en pause
 * en même temps : le rayon se retrouve sans personne. Les stagiaires ne comptent jamais.
 */
export function findBreakGaps(people: CoveragePerson[], window?: { start: number; end: number } | null): BreakGap[] {
  const byRole = new Map<string, { s: number; e: number; bs: number | null; be: number | null }[]>();
  for (const p of people) {
    if (p.role === "stagiaire") continue;
    const s = toMin(p.start);
    const e = toMin(p.end);
    if (s === null || e === null || e <= s) continue;
    const bs = toMin(p.breakStart);
    const be = toMin(p.breakEnd);
    const hasBreak = bs !== null && be !== null && be > bs;
    if (!byRole.has(p.role)) byRole.set(p.role, []);
    byRole.get(p.role)!.push({ s, e, bs: hasBreak ? bs : null, be: hasBreak ? be : null });
  }

  const out: BreakGap[] = [];
  for (const [role, list] of byRole) {
    const from = Math.max(Math.min(...list.map((p) => p.s)), window?.start ?? 0);
    const to = Math.min(Math.max(...list.map((p) => p.e)), window?.end ?? 24 * 60);
    const ranges: { start: number; end: number }[] = [];
    for (let m = Math.ceil(from / STEP) * STEP; m < to; m += STEP) {
      const planned = list.filter((p) => p.s <= m && p.e > m);
      if (planned.length === 0) continue;
      const allOnBreak = planned.every((p) => p.bs !== null && p.be !== null && p.bs <= m && p.be > m);
      if (!allOnBreak) continue;
      const last = ranges[ranges.length - 1];
      if (last && last.end === m) last.end = m + STEP;
      else ranges.push({ start: m, end: m + STEP });
    }
    if (ranges.length > 0) out.push({ role, ranges });
  }
  return out;
}
