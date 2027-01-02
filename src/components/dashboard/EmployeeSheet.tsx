import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Save, Shield, PenTool, User, Loader2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { getDisplayName } from "@/lib/format";
import { useAuth } from "@/hooks/useAuth";
import { getRoleColors, getExtraRoleKeys } from "@/lib/role-colors";
import { EmployeeRoleChanges } from "./EmployeeRoleChanges";
import { useRoleHistory } from "@/hooks/useEmployeeRoles";
import { useStore } from "@/hooks/useStore";


const ROLE_KEYS = ["responsable", "technique", "editorial", "stock", "caisse", "stagiaire"] as const;

interface Employee {
  id: string;
  name: string;
  last_name?: string | null;
  email: string | null;
  role: string;
  store_id?: string | null;
  _baseRole?: string;
  contract_hours: number;
  is_active: boolean;
  is_cadre?: boolean;
  secondary_roles?: string[] | null;
}


interface AppAccount {
  id: string;
  email: string;
  role: string;
}

interface EmployeeSheetProps {
  employee: Employee | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account?: AppAccount | null;
  onUpdateAccountRole?: (userId: string, newRole: string) => Promise<void>;
}

export function EmployeeSheet({ employee, open, onOpenChange, account, onUpdateAccountRole }: EmployeeSheetProps) {
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const { currentStore } = useStore();
  const roleHistory = useRoleHistory(employee ? [employee.id] : []);
  const multiRolesEnabled = currentStore?.has_multi_roles === true;
  const extraRoleKeys = getExtraRoleKeys(currentStore?.has_multi_roles, currentStore?.has_two_floors);
  const { role: appRole } = useAuth();
  const canEditCadre = appRole === "admin" || appRole === "manager";
  const [name, setName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("technique");
  const [hours, setHours] = useState("36");
  const [isCadre, setIsCadre] = useState(false);
  const [secondaryRoles, setSecondaryRoles] = useState<string[]>([]);
  const [accessRole, setAccessRole] = useState("user");
  const [savingAccessRole, setSavingAccessRole] = useState(false);

  useEffect(() => {
    if (employee) {
      setName(employee.name);
      setLastName(employee.last_name || "");
      setEmail(employee.email || "");
      setRole(employee._baseRole ?? employee.role);
      setHours(String(employee.contract_hours));
      setIsCadre(Boolean((employee as any).is_cadre));
      setSecondaryRoles(((employee as any).secondary_roles as string[] | null) || []);
    }
  }, [employee]);


  useEffect(() => {
    if (account) {
      setAccessRole(account.role);
    }
  }, [account]);

  const ACCESS_ROLES = [
    { value: "admin", label: t("access.admin"), icon: Shield, desc: t("access.admin.desc") },
    { value: "manager", label: t("access.manager"), icon: PenTool, desc: t("access.manager.desc") },
    { value: "editor", label: t("access.editor"), icon: PenTool, desc: t("access.editor.desc") },
    { value: "user", label: t("access.user"), icon: User, desc: t("access.user.desc") },
  ] as const;

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!employee) return;
      const trimmedFirst = name.trim();
      const trimmedLast = lastName.trim();
      if (!trimmedFirst && !trimmedLast) throw new Error(t("misc.nameRequired"));
      const parsedHours = Number(hours);
      const nextContractHours = Number.isFinite(parsedHours) && parsedHours >= 0 ? parsedHours : 36;
      console.log("[EmployeeSheet] saving", { rawHours: hours, parsedHours, nextContractHours, employeeId: employee.id });
      const { error } = await supabase
        .from("employees")
        .update({
          name: trimmedFirst || trimmedLast,
          last_name: trimmedLast || null,
          email: email.trim() || null,
          role,
          contract_hours: nextContractHours,
          secondary_roles: secondaryRoles.filter((r) => r !== role),
          ...(canEditCadre ? { is_cadre: isCadre } : {}),

        })
        .eq("id", employee.id);
      if (error) throw error;
      const { data: verify } = await supabase.from("employees").select("contract_hours").eq("id", employee.id).maybeSingle();
      console.log("[EmployeeSheet] verified DB value=", verify?.contract_hours);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      queryClient.invalidateQueries({ queryKey: ["schedule-employees"] });
      queryClient.invalidateQueries({ queryKey: ["store-employees"] });
      queryClient.invalidateQueries({ queryKey: ["direction-employees"] });
      toast.success(t("sheet.employeeUpdated"));
      onOpenChange(false);
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const handleAccessRoleChange = async (newRole: string) => {
    if (!account || !onUpdateAccountRole) return;
    setAccessRole(newRole);
    setSavingAccessRole(true);
    try {
      await onUpdateAccountRole(account.id, newRole);
      toast.success(t("sheet.accessRoleUpdated"));
    } catch (e: any) {
      toast.error(e.message || "Error");
      setAccessRole(account.role);
    }
    setSavingAccessRole(false);
  };

  if (!employee) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <div className="h-10 w-10 rounded-full bg-accent/20 flex items-center justify-center text-sm font-bold text-accent">
              {getDisplayName(employee).charAt(0)}
            </div>
            {t("sheet.title")}
          </SheetTitle>
        </SheetHeader>

        <div className="mt-6 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="emp-name">{t("team.name")}</Label>
              <Input id="emp-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("team.name")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="emp-lastname">{t("team.lastName" as any)}</Label>
              <Input id="emp-lastname" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder={t("team.lastName" as any)} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="emp-email">{t("team.email")}</Label>
            <Input id="emp-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@exemple.com" />
          </div>

          <div className="space-y-2">
            <Label>{roleHistory.data?.length ? t("roleChange.base") : t("team.department")}</Label>
            <Select value={role} onValueChange={setRole} disabled={roleHistory.isLoading || !!roleHistory.error || !!roleHistory.data?.length}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {ROLE_KEYS.map((r) => (
                  <SelectItem key={r} value={r}>{t(`role.${r}` as any)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <p className="text-xs text-muted-foreground">{t("roleChange.baseHelp")}</p>
          <EmployeeRoleChanges key={employee.id} employeeId={employee.id} storeId={employee.store_id ?? currentStore?.id ?? null} />

          {multiRolesEnabled && (
          <div className="space-y-2">
            <Label>{t("employee.secondaryRoles" as any)}</Label>
            <p className="text-[11px] text-muted-foreground -mt-1">{t("employee.secondaryRoles.help" as any)}</p>
            <div className="flex flex-wrap gap-1.5">
              {[...ROLE_KEYS, ...extraRoleKeys].filter((r) => r !== role).map((r) => {
                const selected = secondaryRoles.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() =>
                      setSecondaryRoles((prev) => (prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]))
                    }
                    className={`px-2 py-1 rounded-full border text-[11px] transition-colors ${
                      selected ? "border-accent bg-accent/15 text-foreground" : "border-border text-muted-foreground hover:bg-muted/60"
                    }`}
                  >
                    <span className={`inline-block w-2 h-2 rounded-full mr-1 align-middle ${getRoleColors(r).dot}`} />
                    {t(`role.${r}` as any)}
                  </button>
                );
              })}
            </div>
          </div>
          )}


          <div className="space-y-2">
            <Label htmlFor="emp-hours">{t("team.contractHours")}</Label>
            <Input id="emp-hours" type="number" value={hours} onChange={(e) => setHours(e.target.value)} min={0} max={48} className="font-mono-data" />
          </div>

          {canEditCadre && (
          <div className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
            <div className="flex-1 min-w-0">
              <Label htmlFor="emp-cadre" className="text-sm font-medium cursor-pointer">
                {t("employee.isCadre.label" as any)}
              </Label>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {t("employee.isCadre.help" as any)}
              </p>
            </div>
            <Switch id="emp-cadre" checked={isCadre} onCheckedChange={setIsCadre} />
          </div>
          )}

          <Button className="w-full" onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending}>
            <Save className="h-4 w-4 mr-2" />
            {t("sheet.register")}
          </Button>

          {account && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-semibold">{t("sheet.accessRole")}</Label>
                  {savingAccessRole && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                </div>
                <div className="space-y-2">
                  {ACCESS_ROLES.map((ar) => {
                    const Icon = ar.icon;
                    const isSelected = accessRole === ar.value;
                    return (
                      <button
                        key={ar.value}
                        onClick={() => handleAccessRoleChange(ar.value)}
                        disabled={savingAccessRole}
                        className={`w-full flex items-center gap-3 p-3 rounded-lg border text-left transition-colors ${
                          isSelected ? "border-accent bg-accent/10" : "border-border hover:border-accent/50 hover:bg-muted/50"
                        }`}
                      >
                        <Icon className={`h-4 w-4 shrink-0 ${isSelected ? "text-accent" : "text-muted-foreground"}`} />
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium ${isSelected ? "text-foreground" : "text-muted-foreground"}`}>{ar.label}</p>
                          <p className="text-[11px] text-muted-foreground">{ar.desc}</p>
                        </div>
                        {isSelected && <Badge variant="secondary" className="text-[10px] shrink-0">{t("misc.active")}</Badge>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {!account && employee.email && (
            <>
              <Separator />
              <p className="text-xs text-muted-foreground text-center">{t("sheet.noAccountYet")}</p>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
