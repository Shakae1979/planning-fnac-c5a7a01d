import { describe, it, expect } from "vitest";
import { roleAtDate, withDatedRole, employeeRoleAt, type RoleChange } from "@/lib/employee-roles";
import { buildRoleSegments } from "@/lib/day-roles";
import { findBreakGaps } from "@/lib/coverage";
const changes: RoleChange[] = [{ id: "1", employee_id: "adam", effective_date: "2027-01-18", role: "editorial" }];
describe("métiers à date d’effet", () => {
  it("conserve le métier historique avant le 18 janvier", () => expect(roleAtDate("technique", changes, "2027-01-17")).toBe("technique"));
  it("bascule Adam en PE le 18 janvier inclus et après", () => {
    expect(roleAtDate("technique", changes, "2027-01-18")).toBe("editorial");
    expect(roleAtDate("technique", changes, "2027-01-25")).toBe("editorial");
  });
  it("prend le dernier changement applicable, même hors ordre", () => expect(roleAtDate("technique", [{ ...changes[0], id: "2", effective_date: "2027-02-01", role: "stock" }, ...changes], "2027-02-02")).toBe("stock"));
  it("classe au lundi mais applique le changement exact du mercredi", () => {
    const emp = withDatedRole({ id: "adam", role: "technique" }, [{ ...changes[0], effective_date: "2027-01-20" }], "2027-01-18");
    expect(emp.role).toBe("technique");
    expect(employeeRoleAt(emp, "2027-01-19")).toBe("technique");
    expect(employeeRoleAt(emp, "2027-01-20")).toBe("editorial");
  });
  it("les métiers du jour restent prioritaires", () => {
    const role = roleAtDate("technique", changes, "2027-01-18");
    expect(buildRoleSegments([{ employee_id: "adam", date: "2027-01-18", role: "caisse", start_time: "10:00", end_time: "12:00" }], role, "09:00", "18:00").map((s) => s.role)).toEqual(["editorial", "caisse", "editorial"]);
  });
  it("Kévin reste en PT avant et après le 18 janvier", () => {
    expect(withDatedRole({ id: "kevin", role: "technique" }, changes, "2027-01-17").role).toBe("technique");
    expect(withDatedRole({ id: "kevin", role: "technique" }, changes, "2027-01-18").role).toBe("technique");
  });
  it("attribue la pause d’Adam à son nouveau rayon dès le 18 janvier", () => {
    const emp = withDatedRole({ id: "adam", role: "technique" }, changes, "2027-01-18");
    const gaps = findBreakGaps([{ role: employeeRoleAt(emp, "2027-01-18"), start: "09:00", end: "17:00", breakStart: "12:00", breakEnd: "12:30" }]);
    expect(gaps).toEqual([{ role: "editorial", ranges: [{ start: 720, end: 750 }] }]);
  });
  it("retirer le changement rétablit le métier de base et isole les collaborateurs", () => {
    expect(withDatedRole({ id: "kevin", role: "technique" }, changes, "2027-01-18").role).toBe("technique");
    expect(withDatedRole(withDatedRole({ id: "adam", role: "technique" }, changes, "2027-01-25"), [], "2027-01-25").role).toBe("technique");
  });
});
