export interface RoleChange {
  id: string;
  employee_id: string;
  effective_date: string;
  role: string;
}
export interface DatedRole {
  id: string;
  role: string;
  _baseRole?: string;
  _roleChanges?: RoleChange[];
}
/** ISO local dates compare chronologically; no UTC conversion. */
export function roleAtDate(baseRole: string, changes: readonly RoleChange[], date: string): string {
  let result = baseRole;
  let latest = "";
  for (const change of changes) {
    if (change.effective_date <= date && change.effective_date > latest) {
      latest = change.effective_date;
      result = change.role;
    }
  }
  return result;
}
export function employeeRoleAt(employee: DatedRole, date: string): string {
  return roleAtDate(employee._baseRole ?? employee.role, employee._roleChanges ?? [], date);
}
export function withDatedRole<T extends DatedRole>(employee: T, changes: RoleChange[], date: string) {
  const base = employee._baseRole ?? employee.role;
  const history = changes.filter((c) => c.employee_id === employee.id);
  return { ...employee, _baseRole: base, _roleChanges: history, role: roleAtDate(base, history, date) };
}
