import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { withDatedRole, type DatedRole, type RoleChange } from "@/lib/employee-roles";

const EMPTY: RoleChange[] = [];
export async function fetchRoleHistory(ids: string[]): Promise<RoleChange[]> {
      const result: RoleChange[] = [];
      for (let i = 0; i < ids.length; i += 100) {
        let offset = 0;
        for (;;) {
          const { data, error } = await supabase.from("employee_role_changes")
            .select("id,employee_id,effective_date,role").in("employee_id", ids.slice(i, i + 100))
            .order("effective_date").order("id").range(offset, offset + 999);
          if (error) throw error;
          if (!data?.length) break;
          result.push(...data);
          offset += data.length;
        }
      }
      return result;
}

export function useRoleHistory(employeeIds: string[]) {
  const ids = [...new Set(employeeIds)].sort();
  return useQuery({
    queryKey: ["employee-role-changes", ids],
    enabled: ids.length > 0,
    staleTime: 5 * 60_000,
    queryFn: () => fetchRoleHistory(ids),
  });
}
export function useDatedEmployees<T extends DatedRole>(employees: T[] | undefined, date: string) {
  const query = useRoleHistory((employees ?? []).map((e) => e.id));
  const changes = query.data ?? EMPTY;
  return {
    ...query,
    employees: useMemo(() => (employees ?? []).map((e) => withDatedRole(e, changes, date)), [employees, changes, date]),
  };
}
