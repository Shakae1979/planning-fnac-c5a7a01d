import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Plus, Trash2, Pencil, Store, X, Save, Loader2, UserPlus, UserMinus, Crown, ChevronDown, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
import { useStore } from "@/hooks/useStore";
import { InlineStoreSettings } from "./InlineStoreSettings";
import { MocaCodeField } from "./StoreSelfSettings";
import { ScheduleBackup } from "./ScheduleBackup";
import { MocaImport } from "./MocaImport";

interface ManagerInfo {
  user_id: string;
  email: string;
  role: string;
  is_manager: boolean;
}

export function StoreManager() {
  const queryClient = useQueryClient();
  const { refreshStores } = useStore();
  const { t } = useI18n();
  const { role: callerRole } = useAuth();
  const [newName, setNewName] = useState("");
  const [newCity, setNewCity] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCity, setEditCity] = useState("");
  const [addingManagerStoreId, setAddingManagerStoreId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [creatingManagerStoreId, setCreatingManagerStoreId] = useState<string | null>(null);
  const [newManagerEmail, setNewManagerEmail] = useState("");
  const [newManagerPassword, setNewManagerPassword] = useState("");

  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem("fnac-store-collapsed") || "{}") as Record<string, boolean>;
    } catch {
      return {};
    }
  });

  const toggleCollapse = (id: string) => {
    setCollapsed((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      localStorage.setItem("fnac-store-collapsed", JSON.stringify(next));
      return next;
    });
  };

  const { data: stores, isLoading } = useQuery({
    queryKey: ["stores"],
    queryFn: async () => {
      const { data, error } = await supabase.from("stores").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: allUsers } = useQuery({
    queryKey: ["store-all-users"],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("manage-users", {
        body: { action: "list" },
      });
      if (error) throw error;
      return (data || []) as { id: string; email: string; role: string; stores: { store_id: string; store_name: string; is_manager: boolean }[] }[];
    },
  });

  // Build managers map by store_id
  const storeManagers: Record<string, ManagerInfo[]> = {};
  if (allUsers) {
    for (const u of allUsers) {
      if (u.role === "editor" || u.role === "admin" || u.role === "manager") {
        for (const s of u.stores || []) {
          if (!storeManagers[s.store_id]) storeManagers[s.store_id] = [];
          storeManagers[s.store_id].push({ user_id: u.id, email: u.email, role: u.role, is_manager: s.is_manager });
        }
      }
    }
  }

  const addMutation = useMutation({
    mutationFn: async () => {
      const trimmedName = newName.trim();
      const trimmedCity = newCity.trim();
      if (!trimmedName || !trimmedCity) throw new Error(t("store.nameAndCity"));
      const { error } = await supabase.from("stores").insert({ name: trimmedName, city: trimmedCity });
      if (error) throw error;
    },
    onSuccess: () => {
      setNewName(""); setNewCity("");
      queryClient.invalidateQueries({ queryKey: ["stores"] });
      refreshStores();
      toast.success(t("store.created"));
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, name, city }: { id: string; name: string; city: string }) => {
      const { error } = await supabase.from("stores").update({ name, city }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setEditingId(null);
      queryClient.invalidateQueries({ queryKey: ["stores"] });
      refreshStores();
      toast.success(t("store.updated"));
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("stores").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stores"] });
      refreshStores();
      toast.success(t("store.deleted"));
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const assignMutation = useMutation({
    mutationFn: async ({ user_id, store_id }: { user_id: string; store_id: string }) => {
      const { data, error } = await supabase.functions.invoke("manage-users", {
        body: { action: "assign_store", user_id, store_id },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
    },
    onSuccess: () => {
      setAddingManagerStoreId(null);
      setSelectedUserId("");
      queryClient.invalidateQueries({ queryKey: ["store-all-users"] });
      toast.success(t("store.managerAssigned"));
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const unassignMutation = useMutation({
    mutationFn: async ({ user_id, store_id }: { user_id: string; store_id: string }) => {
      const { data, error } = await supabase.functions.invoke("manage-users", {
        body: { action: "unassign_store", user_id, store_id },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["store-all-users"] });
      toast.success(t("store.managerRemoved"));
    },
    onError: (err) => toast.error((err as Error).message),
  });
  const setManagerMutation = useMutation({
    mutationFn: async ({ user_id, store_id, is_manager }: { user_id: string; store_id: string; is_manager: boolean }) => {
      const { data, error } = await supabase.functions.invoke("manage-users", {
        body: { action: "set_manager", user_id, store_id, is_manager },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["store-all-users"] });
      toast.success(t("store.managerSet" as any));
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const createManagerMutation = useMutation({
    mutationFn: async ({ email, password, store_id }: { email: string; password: string; store_id: string }) => {
      const { data, error } = await supabase.functions.invoke("manage-users", {
        body: { action: "create", email, password, role: "editor", store_id },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
    },
    onSuccess: () => {
      setCreatingManagerStoreId(null);
      setNewManagerEmail("");
      setNewManagerPassword("");
      queryClient.invalidateQueries({ queryKey: ["store-all-users"] });
      toast.success(t("store.managerCreated" as any));
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const { data: employeeCounts } = useQuery({
    queryKey: ["store-employee-counts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("employees").select("store_id").eq("is_active", true);
      if (error) throw error;
      const counts: Record<string, number> = {};
      (data ?? []).forEach((e) => {
        if (e.store_id) counts[e.store_id] = (counts[e.store_id] || 0) + 1;
      });
      return counts;
    },
  });

  // Emails of active employees grouped by store — used to restrict the
  // "Ajouter un responsable" dropdown to people who already belong to the store.
  const { data: employeeEmailsByStore } = useQuery({
    queryKey: ["store-employee-emails"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("employees")
        .select("store_id, email")
        .eq("is_active", true)
        .not("email", "is", null);
      if (error) throw error;
      const map: Record<string, Set<string>> = {};
      (data ?? []).forEach((e: any) => {
        if (!e.store_id || !e.email) return;
        if (!map[e.store_id]) map[e.store_id] = new Set();
        map[e.store_id].add(String(e.email).toLowerCase());
      });
      return map;
    },
  });

  const toggleABMutation = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const { error } = await supabase.from("stores").update({ has_ab_weeks: enabled } as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stores"] });
      refreshStores();
      toast.success(t("store.updated"));
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const toggleLunchBreakMutation = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const { error } = await supabase.from("stores").update({ has_lunch_break: enabled } as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stores"] });
      refreshStores();
      toast.success(t("store.updated"));
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const toggleMultiRolesMutation = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const { error } = await supabase.from("stores").update({ has_multi_roles: enabled } as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stores"] });
      refreshStores();
      toast.success(t("store.updated"));
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const toggleTwoFloorsMutation = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const { error } = await supabase.from("stores").update({ has_two_floors: enabled } as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stores"] });
      refreshStores();
      toast.success(t("store.updated"));
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const toggleBudgetMutation = useMutation({
    mutationFn: async ({ id, enabled, field }: { id: string; enabled: boolean; field?: string }) => {
      const { error } = await supabase.from("stores").update({ [field ?? "has_budget"]: enabled } as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stores"] });
      refreshStores();
      toast.success(t("store.updated"));
    },
    onError: (err) => toast.error((err as Error).message),
  });



  // Editors/admins available to assign (not already assigned to this store)
  const getAvailableUsers = (storeId: string) => {
    const assigned = new Set((storeManagers[storeId] || []).map((m) => m.user_id));
    const allowedEmails = employeeEmailsByStore?.[storeId] ?? new Set<string>();
    return (allUsers || []).filter(
      (u) =>
        (u.role === "editor" || u.role === "admin" || u.role === "manager") &&
        !assigned.has(u.id) &&
        !!u.email &&
        allowedEmails.has(u.email.toLowerCase())
    );
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
        <Store className="h-5 w-5" />
        {t("store.title")}
      </h2>

      <MocaImport />


      <div className="kpi-card">
        <h3 className="text-sm font-semibold text-muted-foreground mb-3">{t("store.add")}</h3>
        <div className="flex items-end gap-3 flex-wrap">
          <div className="flex-1 min-w-[180px]">
            <label className="text-xs text-muted-foreground">{t("store.name")}</label>
            <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Fnac Bruxelles" className="mt-1" />
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="text-xs text-muted-foreground">{t("store.city")}</label>
            <Input value={newCity} onChange={(e) => setNewCity(e.target.value)} placeholder="Bruxelles" className="mt-1" />
          </div>
          <Button size="sm" onClick={() => addMutation.mutate()} disabled={addMutation.isPending}>
            {addMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Plus className="h-3.5 w-3.5 mr-1" />}
            {t("action.add")}
          </Button>
        </div>
      </div>

      <div className="kpi-card">
        <h3 className="text-sm font-semibold text-muted-foreground mb-3">
          {t("store.stores")} ({stores?.length ?? 0})
        </h3>
        {isLoading ? (
          <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : (
          <div className="space-y-3">
            {(stores ?? []).map((store) => {
              const isEditing = editingId === store.id;
              const count = employeeCounts?.[store.id] ?? 0;
              const managers = storeManagers[store.id] || [];
              const isAddingManager = addingManagerStoreId === store.id;
              const availableUsers = getAvailableUsers(store.id);
              const isCollapsed = !!collapsed[store.id];

              if (isEditing) {
                return (
                  <div key={store.id} className="flex items-center gap-2 py-2 px-2 rounded bg-muted/30 border">
                    <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="h-8 text-sm flex-1" placeholder={t("store.name")} />
                    <Input value={editCity} onChange={(e) => setEditCity(e.target.value)} className="h-8 text-sm w-32" placeholder={t("store.city")} />
                    <Button size="sm" onClick={() => updateMutation.mutate({ id: store.id, name: editName.trim(), city: editCity.trim() })} disabled={updateMutation.isPending}>
                      <Save className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                );
              }

              const isDirectionStore = (store as any).is_direction === true;
              const activeFeatures = [
                (store as any).has_ab_weeks && t("store.abWeeks" as any),
                (store as any).has_lunch_break && t("store.lunchBreak" as any),
                (store as any).has_multi_roles && t("store.multiRoles" as any),
                (store as any).has_two_floors && t("store.twoFloors" as any),
              ].filter(Boolean) as string[];

              return (
                <div key={store.id} className={`rounded-lg border bg-card p-3 space-y-2 ${isDirectionStore ? "border-amber-300/50" : ""}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${isDirectionStore ? "bg-amber-100 dark:bg-amber-900/30" : "bg-accent/20"}`}>
                        {isDirectionStore ? <Crown className="h-4 w-4 text-amber-500" /> : <Store className="h-4 w-4 text-accent" />}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{store.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {store.city} · {count} {t(count !== 1 ? "misc.collaborators" as any : "misc.collaborator" as any)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                        title={isCollapsed ? t("store.expand" as any) : t("store.collapse" as any)}
                        onClick={() => toggleCollapse(store.id)}
                      >
                        {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground"
                        onClick={() => { setEditingId(store.id); setEditName(store.name); setEditCity(store.city); }}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      {!isDirectionStore && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm" className="text-destructive/60 hover:text-destructive">
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>{t("store.deleteTitle")} {store.name}</AlertDialogTitle>
                              <AlertDialogDescription>
                                {count > 0
                                  ? `${count} ${t("store.employeesDetached")}`
                                  : t("store.irreversible")}
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>{t("action.cancel")}</AlertDialogCancel>
                              <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => deleteMutation.mutate(store.id)}>
                                {t("action.delete")}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                  </div>

                  {isCollapsed ? (
                    <div className="pl-11 flex flex-wrap gap-1.5">
                      {activeFeatures.length === 0 ? (
                        <span className="text-[10px] text-muted-foreground italic">{t("store.noActiveFeatures" as any)}</span>
                      ) : (
                        activeFeatures.map((feature) => (
                          <Badge key={feature} variant="secondary" className="text-[10px] px-1.5 py-0 h-5 font-normal">
                            {feature}
                          </Badge>
                        ))
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {/* A/B weeks toggle */}
                      <div className="pl-11 flex items-center gap-2 py-1">
                        <Switch
                          checked={(store as any).has_ab_weeks ?? false}
                          onCheckedChange={(checked) => toggleABMutation.mutate({ id: store.id, enabled: checked })}
                          disabled={toggleABMutation.isPending}
                        />
                        <div>
                          <span className="text-xs font-medium text-foreground">{t("store.abWeeks" as any)}</span>
                          <span className="text-[10px] text-muted-foreground ml-1.5">{t("store.abWeeksDesc" as any)}</span>
                        </div>
                      </div>

                      {/* Lunch break toggle */}
                      <div className="pl-11 flex items-center gap-2 py-1">
                        <Switch
                          checked={(store as any).has_lunch_break ?? false}
                          onCheckedChange={(checked) => toggleLunchBreakMutation.mutate({ id: store.id, enabled: checked })}
                          disabled={toggleLunchBreakMutation.isPending}
                        />
                        <div>
                          <span className="text-xs font-medium text-foreground">{t("store.lunchBreak" as any)}</span>
                          <span className="text-[10px] text-muted-foreground ml-1.5">{t("store.lunchBreakDesc" as any)}</span>
                        </div>
                      </div>

                      {/* Multi-roles toggle */}
                      <div className="pl-11 flex items-center gap-2 py-1">
                        <Switch
                          checked={(store as any).has_multi_roles ?? false}
                          onCheckedChange={(checked) => toggleMultiRolesMutation.mutate({ id: store.id, enabled: checked })}
                          disabled={toggleMultiRolesMutation.isPending}
                        />
                        <div>
                          <span className="text-xs font-medium text-foreground">{t("store.multiRoles" as any)}</span>
                          <span className="text-[10px] text-muted-foreground ml-1.5">{t("store.multiRolesDesc" as any)}</span>
                        </div>
                      </div>

                      {/* Two floors toggle (only meaningful with multi-roles) */}
                      {(store as any).has_multi_roles && (
                        <div className="pl-16 flex items-center gap-2 py-1 border-l-2 border-border ml-11">
                          <Switch
                            checked={(store as any).has_two_floors ?? false}
                            onCheckedChange={(checked) => toggleTwoFloorsMutation.mutate({ id: store.id, enabled: checked })}
                            disabled={toggleTwoFloorsMutation.isPending}
                          />
                          <div>
                            <span className="text-xs font-medium text-foreground">{t("store.twoFloors" as any)}</span>
                            <span className="text-[10px] text-muted-foreground ml-1.5">{t("store.twoFloorsDesc" as any)}</span>
                          </div>
                        </div>
                      )}

                      {/* Budget toggle */}
                      <div className="pl-11 flex items-center gap-2 py-1">
                        <Switch
                          checked={(store as any).has_budget ?? false}
                          onCheckedChange={(checked) => toggleBudgetMutation.mutate({ id: store.id, enabled: checked })}
                          disabled={toggleBudgetMutation.isPending}
                        />
                        <div>
                          <span className="text-xs font-medium text-foreground">{t("store.budget" as any)}</span>
                          <span className="text-[10px] text-muted-foreground ml-1.5">{t("store.budgetDesc" as any)}</span>
                        </div>
                      </div>
                      <div className="pl-11 py-1">
                        <MocaCodeField storeId={store.id} />
                        <div className="pt-2"><ScheduleBackup compact storeId={store.id} storeName={store.name} /></div>
                      </div>
                      {/* Budget toggle */}
                      <div className="pl-11 flex items-center gap-2 py-1">
                        <Switch
                          checked={(store as any).has_weather ?? false}
                          onCheckedChange={(checked) => toggleBudgetMutation.mutate({ id: store.id, enabled: checked, field: "has_weather" })}
                          disabled={toggleBudgetMutation.isPending}
                        />
                        <div>
                          <span className="text-xs font-medium text-foreground">{t("store.weather" as any)}</span>
                          <span className="text-[10px] text-muted-foreground ml-1.5">{t("store.weatherDesc" as any)}</span>
                        </div>
                      </div>
                      {/* Budget toggle */}
                      <div className="pl-11 flex items-center gap-2 py-1">
                        <Switch
                          checked={(store as any).has_shift_swaps ?? false}
                          onCheckedChange={(checked) => toggleBudgetMutation.mutate({ id: store.id, enabled: checked, field: "has_shift_swaps" })}
                          disabled={toggleBudgetMutation.isPending}
                        />
                        <div>
                          <span className="text-xs font-medium text-foreground">{t("store.shiftSwaps" as any)}</span>
                          <span className="text-[10px] text-muted-foreground ml-1.5">{t("store.shiftSwapsDesc" as any)}</span>
                        </div>
                      </div>

                      {/* Managers section */}
                      <div className="pl-11 space-y-1">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {t("store.managers")}
                        </div>
                        {managers.length === 0 && (
                          <p className="text-xs text-muted-foreground italic">{t("store.noManager")}</p>
                        )}
                        {managers.map((mgr) => (
                          <div key={mgr.user_id} className="flex items-center justify-between py-1 px-2 rounded bg-accent/5 text-xs group">
                            <span className="flex items-center gap-1.5">
                              {mgr.is_manager ? (
                                <Crown className="h-3.5 w-3.5 text-amber-500" />
                              ) : (
                                <span className="text-sm">👤</span>
                              )}
                              <span className="font-medium text-foreground">{mgr.email}</span>
                              <span className="text-muted-foreground">({mgr.role})</span>
                              {mgr.is_manager && (
                                <Badge variant="outline" className="text-[9px] px-1 py-0 h-4 border-amber-500/50 text-amber-600">
                                  Store Manager
                                </Badge>
                              )}
                            </span>
                            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              {callerRole === "admin" && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className={`h-6 w-6 p-0 ${mgr.is_manager ? "text-amber-500 hover:text-amber-600" : "text-muted-foreground hover:text-amber-500"}`}
                                  title={mgr.is_manager ? t("store.removeManager" as any) : t("store.setAsManager" as any)}
                                  onClick={() => setManagerMutation.mutate({ user_id: mgr.user_id, store_id: store.id, is_manager: !mgr.is_manager })}
                                  disabled={setManagerMutation.isPending}
                                >
                                  <Crown className="h-3 w-3" />
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 text-destructive/50 hover:text-destructive"
                                onClick={() => unassignMutation.mutate({ user_id: mgr.user_id, store_id: store.id })}
                                disabled={unassignMutation.isPending}
                              >
                                <UserMinus className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        ))}

                        {isAddingManager ? (
                          <div className="space-y-2 mt-1">
                            <div className="flex items-center gap-2">
                              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                                <SelectTrigger className="h-8 text-xs flex-1">
                                  <SelectValue placeholder={t("store.selectUser")} />
                                </SelectTrigger>
                                <SelectContent>
                                  {availableUsers.length === 0 ? (
                                    <div className="px-2 py-1.5 text-[11px] text-muted-foreground italic">
                                      {t("store.noEligibleUser" as any)}
                                    </div>
                                  ) : (
                                    availableUsers.map((u) => (
                                      <SelectItem key={u.id} value={u.id}>{u.email} ({u.role})</SelectItem>
                                    ))
                                  )}
                                </SelectContent>
                              </Select>
                              <Button
                                size="sm"
                                className="h-8"
                                disabled={!selectedUserId || assignMutation.isPending}
                                onClick={() => assignMutation.mutate({ user_id: selectedUserId, store_id: store.id })}
                              >
                                {assignMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                              </Button>
                              <Button size="sm" variant="ghost" className="h-8" onClick={() => { setAddingManagerStoreId(null); setSelectedUserId(""); }}>
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                            {availableUsers.length === 0 && (
                              <p className="text-[11px] text-muted-foreground">
                                {t("store.noEligibleUserHint" as any)}
                              </p>
                            )}
                            <button
                              type="button"
                              className="text-[11px] text-accent hover:underline"
                              onClick={() => { setAddingManagerStoreId(null); setSelectedUserId(""); setCreatingManagerStoreId(store.id); }}
                            >
                              {t("store.orCreateNew" as any)}
                            </button>
                          </div>
                        ) : creatingManagerStoreId === store.id ? (
                          <div className="space-y-2 mt-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Input
                                type="email"
                                placeholder={t("store.createManagerEmail" as any)}
                                value={newManagerEmail}
                                onChange={(e) => setNewManagerEmail(e.target.value)}
                                className="h-8 text-xs flex-1 min-w-[160px]"
                              />
                              <Input
                                type="password"
                                placeholder={t("store.createManagerPassword" as any)}
                                value={newManagerPassword}
                                onChange={(e) => setNewManagerPassword(e.target.value)}
                                className="h-8 text-xs w-36"
                              />
                              <Button
                                size="sm"
                                className="h-8"
                                disabled={!newManagerEmail.trim() || !newManagerPassword.trim() || createManagerMutation.isPending}
                                onClick={() => createManagerMutation.mutate({ email: newManagerEmail.trim(), password: newManagerPassword.trim(), store_id: store.id })}
                              >
                                {createManagerMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
                              </Button>
                              <Button size="sm" variant="ghost" className="h-8" onClick={() => { setCreatingManagerStoreId(null); setNewManagerEmail(""); setNewManagerPassword(""); }}>
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                            <button
                              type="button"
                              className="text-[11px] text-accent hover:underline"
                              onClick={() => { setCreatingManagerStoreId(null); setNewManagerEmail(""); setNewManagerPassword(""); setAddingManagerStoreId(store.id); }}
                            >
                              {t("store.assignExisting" as any)}
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 mt-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs text-accent hover:text-accent"
                              onClick={() => { setAddingManagerStoreId(store.id); setSelectedUserId(""); }}
                            >
                              <UserPlus className="h-3 w-3 mr-1" />
                              {t("store.addManager")}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs text-accent hover:text-accent"
                              onClick={() => { setCreatingManagerStoreId(store.id); setNewManagerEmail(""); setNewManagerPassword(""); }}
                            >
                              <Plus className="h-3 w-3 mr-1" />
                              {t("store.createManager" as any)}
                            </Button>
                          </div>
                        )}
                      </div>
                      <InlineStoreSettings storeId={store.id} storeName={store.name} />
                    </div>
                  )}
                </div>
              );
            })}
            {(stores ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">{t("store.noStores")}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
