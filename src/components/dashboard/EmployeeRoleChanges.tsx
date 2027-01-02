import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useRoleHistory } from "@/hooks/useEmployeeRoles";
import { useI18n } from "@/lib/i18n";
import { formatDateBE } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const ROLES = ["responsable", "technique", "editorial", "stock", "caisse", "stagiaire"];
export function EmployeeRoleChanges({ employeeId, storeId }: { employeeId: string; storeId: string | null }) {
  const { t } = useI18n();
  const client = useQueryClient();
  const history = useRoleHistory([employeeId]);
  const { data: canManage } = useQuery({
    queryKey: ["can-manage-role-changes", storeId],
    enabled: !!storeId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("can_manage_store", { _store_id: storeId });
      if (error) throw error;
      return data;
    },
  });
  const [date, setDate] = useState("");
  const [role, setRole] = useState("editorial");
  const [editingId, setEditingId] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: async (removeId?: string) => {
      if (removeId) {
        const { data, error } = await supabase.from("employee_role_changes").delete().eq("id", removeId).eq("employee_id", employeeId).select("id");
        if (error) throw error;
        if (!data?.length) throw new Error(t("roleChange.denied"));
      } else {
        if (!date) throw new Error(t("roleChange.dateRequired"));
        const values = { employee_id: employeeId, effective_date: date, role };
        const query = editingId
          ? supabase.from("employee_role_changes").update(values).eq("id", editingId).eq("employee_id", employeeId)
          : supabase.from("employee_role_changes").insert(values);
        const { data, error } = await query.select("id");
        if (error) throw error;
        if (!data?.length) throw new Error(t("roleChange.denied"));
      }
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["employee-role-changes"] });
      setDate(""); setEditingId(null);
      toast.success(t("roleChange.saved"));
    },
    onError: (error) => toast.error((error as Error).message),
  });
  return <section className="space-y-2 rounded-lg border p-3" aria-label={t("roleChange.title")}>
    <h3 className="text-sm font-semibold">{t("roleChange.title")}</h3>
    <p className="text-xs text-muted-foreground">{t("roleChange.help")}</p>
    {history.isLoading && <p className="text-xs">{t("roleChange.loading")}</p>}
    {history.error && <p role="alert" className="text-xs text-destructive">{history.error.message}</p>}
    {history.data?.map((change) => <div key={change.id} className="flex items-center gap-2 text-xs">
      <span className="flex-1">{t(`role.${change.role}` as any)} — {t("roleChange.from")} {formatDateBE(new Date(change.effective_date + "T00:00:00"))}</span>
      {canManage && <>
        <Button size="sm" variant="ghost" disabled={mutation.isPending} onClick={() => { setEditingId(change.id); setDate(change.effective_date); setRole(change.role); }}>{t("roleChange.edit")}</Button>
        <Button size="sm" variant="ghost" disabled={mutation.isPending} onClick={() => { if (window.confirm(t("roleChange.confirmDelete"))) mutation.mutate(change.id); }}>{t("action.delete")}</Button>
      </>}
    </div>)}
    {!history.isLoading && !history.error && !history.data?.length && <p className="text-xs text-muted-foreground">{t("roleChange.empty")}</p>}
    {canManage && <>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1"><Label htmlFor="role-effective-date">{t("roleChange.date")}</Label><Input id="role-effective-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="role-effective-role">{t("roleChange.role")}</Label><Select value={role} onValueChange={setRole}><SelectTrigger id="role-effective-role"><SelectValue /></SelectTrigger><SelectContent>{ROLES.map((r) => <SelectItem key={r} value={r}>{t(`role.${r}` as any)}</SelectItem>)}</SelectContent></Select></div>
      </div>
      <Button size="sm" className="w-full" disabled={!date || mutation.isPending || history.isLoading || !!history.error} onClick={() => mutation.mutate(undefined)}>{editingId ? t("roleChange.update") : t("roleChange.add")}</Button>
      {editingId && <Button size="sm" variant="ghost" onClick={() => { setEditingId(null); setDate(""); }}>{t("action.cancel")}</Button>}
    </>}
  </section>;
}
