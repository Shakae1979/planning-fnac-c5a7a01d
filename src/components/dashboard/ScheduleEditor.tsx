import { useDatedEmployees } from "@/hooks/useEmployeeRoles";
import { employeeRoleAt } from "@/lib/employee-roles";
import { ScheduleBackup } from "./ScheduleBackup";
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useStore } from "@/hooks/useStore";
import { useI18n } from "@/lib/i18n";
import { ChevronLeft, Save, Plus, Printer, Copy, ClipboardPaste, X, MessageSquare, AlertTriangle, Wallet, Flag, History, MapPin, RotateCcw, GripVertical, Bell } from "lucide-react";
import { WeekNavigator } from "@/components/WeekNavigator";
import { useStoreEmployees } from "@/hooks/useStoreEmployees";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { getRoleColors, FLOOR_ROLE_KEYS } from "@/lib/role-colors";
import { groupDayRoles, buildRoleSegments, toTime, type DayRoleRow } from "@/lib/day-roles";
import { findBreakGaps } from "@/lib/coverage";
import DayRoleEditor from "./DayRoleEditor";


import { Button } from "@/components/ui/button";
import { formatDateLongBE, formatDateMonthBE, formatDateBE, formatTimeBE, formatLocalDate, getWeekNumber, getDisplayName, sortByRoleOrder, formatAmountBE, parseAmount } from "@/lib/format";
import { notifyTeamWeek } from "@/lib/schedule-notify";
import { useWeather, WeatherBadge } from "@/lib/weather";
import { ShiftSwapManager } from "@/components/swaps/ShiftSwapManager";
import { HourRequestManager } from "@/components/swaps/HourRequests";
import { WeekReviewButton, LastYearMemory } from "@/components/reviews/WeekReview";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

function SortableTr({
  id,
  disabled,
  className,
  children,
}: {
  id: string;
  disabled?: boolean;
  className?: string;
  children: (handle: {
    attributes: ReturnType<typeof useSortable>["attributes"];
    listeners: ReturnType<typeof useSortable>["listeners"];
    isDragging: boolean;
  }) => React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    position: "relative",
    zIndex: isDragging ? 10 : undefined,
  };
  return (
    <tr ref={setNodeRef} style={style} className={className}>
      {children({ attributes, listeners, isDragging })}
    </tr>
  );
}

/** Convert "HHhMM" or "HH:MM" or "HHMM" to "HH:MM" for storage */
function parseTimeBE(input: string): string {
  if (!input) return "";
  const cleaned = input.trim();
  const hMatch = cleaned.match(/^(\d{1,2})h(\d{0,2})$/i);
  if (hMatch) {
    const h = hMatch[1].padStart(2, "0");
    const m = (hMatch[2] || "0").padStart(2, "0");
    return `${h}:${m}`;
  }
  const colonMatch = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (colonMatch) {
    return `${colonMatch[1].padStart(2, "0")}:${colonMatch[2]}`;
  }
  const digits = cleaned.match(/^(\d{2})(\d{2})$/);
  if (digits) {
    return `${digits[1]}:${digits[2]}`;
  }
  const hourOnly = cleaned.match(/^(\d{1,2})$/);
  if (hourOnly) {
    return `${hourOnly[1].padStart(2, "0")}:00`;
  }
  return cleaned;
}

/** Convert stored "HH:MM" to display "HHhMM" */
function displayTimeBE(value: string): string {
  if (!value) return "";
  return formatTimeBE(value);
}

const SPECIAL_KEYWORDS = ["roulement", "ext", "ferie", "repos"];
const DAY_KEYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"] as const;

import { ROLE_COLORS as CENTRAL_ROLE_COLORS, ROLE_KEYS } from "@/lib/role-colors";

const DEPT_COLORS: Record<string, { bg: string; border: string }> = Object.fromEntries(
  ROLE_KEYS.map((key) => [key, { bg: CENTRAL_ROLE_COLORS[key].editorBg, border: CENTRAL_ROLE_COLORS[key].borderL }])
);
type DayKey = (typeof DAY_KEYS)[number];

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatWeekDate(date: Date): string {
  return formatLocalDate(date);
}

function addWeeks(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + 7 * n);
  return d;
}

interface ScheduleRow {
  employee_id: string;
  employee_name: string;
  [key: string]: string | number | null | undefined;
}

function getDayDate(monday: Date, dayIndex: number): string {
  const d = new Date(monday);
  d.setDate(d.getDate() + dayIndex);
  return formatLocalDate(d);
}

/** Les 7 dates (lundi → dimanche) d'une semaine à partir de sa date de lundi (YYYY-MM-DD). */
function weekDatesFrom(mondayStr: string): string[] {
  const [y, m, d] = mondayStr.split("-").map(Number);
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(y, m - 1, d + i);
    return formatLocalDate(dt);
  });
}


export function ScheduleEditor() {
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const [weekOffset, setWeekOffset] = useState(0);
  const currentMonday = addWeeks(getMonday(new Date()), weekOffset);
  const weekStr = formatWeekDate(currentMonday);

  const weekSunday = new Date(currentMonday);
  weekSunday.setDate(weekSunday.getDate() + 6);
  const weekEndStr = formatWeekDate(weekSunday);

  const ROLE_ORDER = ["responsable", "technique", "editorial", "stock", "caisse", "stagiaire"];

  const DAYS = DAY_KEYS.map((key) => ({
    key,
    label: t(`day.short.${key}` as any),
  }));

  const { currentStore } = useStore();
  const { weekStartMin, weekEndMin, getDayRange } = useStoreSettings();
  const isDirection = currentStore?.is_direction === true;
  const hasLunchBreak = currentStore?.has_lunch_break === true && !isDirection;

  const TIME_SLOTS = useMemo(() => {
    const slots: string[] = [];
    for (let m = weekStartMin; m <= weekEndMin; m += 30) {
      slots.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
    }
    return slots;
  }, [weekStartMin, weekEndMin]);

  // Fetch all non-direction stores for location options in direction mode
  const { data: allStores } = useQuery({
    queryKey: ["all-stores-for-direction"],
    enabled: isDirection,
    queryFn: async () => {
      const { data, error } = await supabase.from("stores").select("id, name, city").eq("is_direction", false).order("name");
      if (error) throw error;
      return data;
    },
  });

  const locationOptions = useMemo(() => {
    if (!allStores) return [];
    const options = allStores.map((s) => ({ value: s.name, label: `${s.name} (${s.city})` }));
    options.push({ value: "Centrale", label: "Centrale" });
    options.push({ value: "EXT", label: t("schedule.exterior") });
    options.push({ value: "REPOS", label: t("schedule.off" as any) || "Repos" });
    return options;
  }, [allStores, t]);

  // Direction: use useStoreEmployees to get matched employees
  const { employees: directionEmployees } = useStoreEmployees(ROLE_ORDER);

  const { data: regularEmployees } = useQuery({
    // Clé dédiée : les écrans de gestion partagent une autre liste, triée par nom.
    queryKey: ["schedule-employees", currentStore?.id],
    enabled: !!currentStore && !isDirection,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      let query = supabase.from("employees").select("*").eq("is_active", true).order("name");
      if (currentStore) query = query.eq("store_id", currentStore.id);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const empKey = ["schedule-employees", currentStore?.id];

  const sortEmployeeList = (list: any[]) =>
    [...list].sort((a: any, b: any) => {
      const ra = ROLE_ORDER.indexOf(a.role);
      const rb = ROLE_ORDER.indexOf(b.role);
      const orderA = ra === -1 ? ROLE_ORDER.length : ra;
      const orderB = rb === -1 ? ROLE_ORDER.length : rb;
      if (orderA !== orderB) return orderA - orderB;
      const soA = a.sort_order ?? 0;
      const soB = b.sort_order ?? 0;
      if (soA !== soB) return soA - soB;
      return a.name.localeCompare(b.name, "fr");
    });

  const reorderMutation = useMutation({
    // Une seule opération atomique : l'ordre complet du groupe est enregistré en un appel
    mutationFn: async (updates: { id: string; sort_order: number }[]) => {
      const ids = [...updates].sort((a, b) => a.sort_order - b.sort_order).map((u) => u.id);
      const { error } = await (supabase as any).rpc("set_employee_order", { _ids: ids });
      if (error) throw error;
    },
    // Pas de rechargement pendant l'enregistrement : l'ordre affiché reste celui choisi
    onMutate: async (updates: { id: string; sort_order: number }[]) => {
      await queryClient.cancelQueries({ queryKey: empKey });
      const previous = queryClient.getQueryData(empKey);
      queryClient.setQueryData(empKey, (old: any) => {
        if (!Array.isArray(old)) return old;
        const map = new Map(updates.map((u) => [u.id, u.sort_order]));
        return sortEmployeeList(old.map((e: any) => (map.has(e.id) ? { ...e, sort_order: map.get(e.id) } : e)));
      });
      return { previous };
    },
    onSuccess: () => toast.success(t("schedule.orderSaved" as any)),
    onError: (_e, _v, ctx: any) => {
      if (ctx?.previous !== undefined) queryClient.setQueryData(empKey, ctx.previous);
      toast.error(t("schedule.orderError" as any));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: empKey });
      queryClient.invalidateQueries({ queryKey: ["employees", currentStore?.id] });
      queryClient.invalidateQueries({ queryKey: ["direction-employees"] });
      queryClient.invalidateQueries({ queryKey: ["store-employees"] });
    },
  });

  const dndSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !employees) return;
    const activeEmp = employees.find((e) => e.id === active.id);
    const overEmp = employees.find((e) => e.id === over.id);
    if (!activeEmp || !overEmp || activeEmp.role !== overEmp.role) return;
    const groupIds = employees.filter((e) => e.role === activeEmp.role).map((e) => e.id);
    const oldIndex = groupIds.indexOf(active.id as string);
    const newIndex = groupIds.indexOf(over.id as string);
    if (oldIndex === -1 || newIndex === -1) return;
    const newGroup = arrayMove(groupIds, oldIndex, newIndex);
    // Tout le groupe reçoit une position distincte (y compris ceux jamais classés)
    const updates = newGroup.map((id, idx) => ({ id, sort_order: idx }));
    reorderMutation.mutate(updates);
  };

  // Toujours dériver l'ordre à l'affichage afin qu'aucune réponse ou donnée en cache
  // ne puisse réintroduire un tri alphabétique dans l'encodage.
  const rawEmployees = useMemo(
    () => sortByRoleOrder((isDirection ? directionEmployees : regularEmployees) ?? [], ROLE_ORDER),
    [isDirection, directionEmployees, regularEmployees]
  );

  const { employees: datedEmployees, error: roleChangesError } = useDatedEmployees(rawEmployees, weekStr);
  const employees = sortByRoleOrder(datedEmployees, ROLE_ORDER);

  const { data: schedules, isLoading } = useQuery({
    queryKey: ["schedules", weekStr],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("weekly_schedules")
        .select("*")
        .eq("week_start", weekStr);
      if (error) throw error;
      return data;
    },
  });

  const { data: templatesA } = useQuery({
    queryKey: ["templates-a"],
    queryFn: async () => {
      const { data, error } = await supabase.from("weekly_schedules").select("*").eq("week_start", "1970-01-05");
      if (error) throw error;
      return data;
    },
  });
  const { data: templatesB } = useQuery({
    queryKey: ["templates-b"],
    queryFn: async () => {
      const { data, error } = await supabase.from("weekly_schedules").select("*").eq("week_start", "1970-01-12");
      if (error) throw error;
      return data;
    },
  });

  const { data: conges } = useQuery({
    queryKey: ["conges-week", weekStr],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("conges")
        .select("*")
        .lte("date_start", weekEndStr)
        .gte("date_end", weekStr);
      if (error) throw error;
      return data;
    },
  });

  const { data: dayComments } = useQuery({
    queryKey: ["day-comments", weekStr, currentStore?.id],
    queryFn: async () => {
      let query = supabase
        .from("day_comments")
        .select("*")
        .eq("week_start", weekStr);
      if (currentStore) query = query.eq("store_id", currentStore.id);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  // Rôle du jour (collaborateurs multi-métiers) — avec plages horaires
  const { data: dayRoles } = useQuery({
    queryKey: ["employee-day-roles", weekStr],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("employee_day_roles")
        .select("employee_id, date, role, start_time, end_time")
        .gte("date", weekStr)
        .lte("date", weekEndStr);
      if (error) throw error;
      return (data || []) as DayRoleRow[];
    },
  });

  const multiRolesEnabled = currentStore?.has_multi_roles === true;
  const dayRoleMap = useMemo(() => (multiRolesEnabled ? groupDayRoles(dayRoles) : {}), [dayRoles, multiRolesEnabled]);

  const saveDayRanges = async (empId: string, dayIndex: number, ranges: { role: string; start: string; end: string }[]) => {
    const date = getDayDate(currentMonday, dayIndex);
    try {
      const { error: delError } = await (supabase as any)
        .from("employee_day_roles")
        .delete()
        .eq("employee_id", empId)
        .eq("date", date);
      if (delError) throw delError;
      if (ranges.length > 0) {
        const { error } = await (supabase as any).from("employee_day_roles").insert(
          ranges.map((r) => ({ employee_id: empId, date, role: r.role, start_time: r.start, end_time: r.end }))
        );
        if (error) throw error;
      }
      queryClient.invalidateQueries({ queryKey: ["employee-day-roles"] });
      queryClient.invalidateQueries({ queryKey: ["team-day-roles"] });
    } catch (e) {
      toast.error(t("misc.errorSaving" as any));
    }
  };



  const [localDayComments, setLocalDayComments] = useState<Record<string, string>>({});
  const [localDayBudgets, setLocalDayBudgets] = useState<Record<string, string>>({});
  const [budgetFocus, setBudgetFocus] = useState<Record<string, boolean>>({});
  const [localFerieDays, setLocalFerieDays] = useState<Record<string, boolean>>({});

  const isDayFerie = (dayKey: string): boolean => {
    if (localFerieDays[dayKey] !== undefined) return localFerieDays[dayKey];
    return dayComments?.find((dc) => dc.day_key === dayKey)?.is_ferie ?? false;
  };

  const isOnLeave = (empId: string, dayIndex: number): string | null => {
    if (!conges) return null;
    const dayDate = getDayDate(currentMonday, dayIndex);
    const match = conges.find(
      (c) => c.employee_id === empId && c.date_start <= dayDate && c.date_end >= dayDate
    );
    return match ? match.type : null;
  };

  const [localEdits, setLocalEdits] = useState<Record<string, Record<string, string>>>({});

  const [copiedEmployee, setCopiedEmployee] = useState<string | null>(null);
  const [copiedDay, setCopiedDay] = useState<string | null>(null);
  const [selectedTargets, setSelectedTargets] = useState<Set<string>>(new Set());
  const [selectedDays, setSelectedDays] = useState<Set<string>>(new Set());
  const [copiedCell, setCopiedCell] = useState<{ empId: string; dayKey: string } | null>(null);
  const [activeInput, setActiveInput] = useState<{ key: string; raw: string } | null>(null);

  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const { data: weather } = useWeather(currentStore?.city, !!currentStore?.has_weather);

  const toggleTarget = (empId: string) => {
    setSelectedTargets((prev) => {
      const next = new Set(prev);
      if (next.has(empId)) next.delete(empId); else next.add(empId);
      return next;
    });
  };

  const toggleDay = (dayKey: string) => {
    setSelectedDays((prev) => {
      const next = new Set(prev);
      if (next.has(dayKey)) next.delete(dayKey); else next.add(dayKey);
      return next;
    });
  };

  const copyEmployeeSchedule = (empId: string) => {
    setCopiedEmployee(empId);
    setCopiedDay(null);
    setSelectedTargets(new Set());
    setSelectedDays(new Set());
    const empName = employees?.find((e) => e.id === empId) ? getDisplayName(employees.find((e) => e.id === empId)!) : "";
    toast.info(`${empName} ${t("copy.copied")} — ${t("copy.checkTargets")}`);
  };

  const copyDaySchedule = (dayKey: string) => {
    setCopiedDay(dayKey);
    setCopiedEmployee(null);
    setSelectedTargets(new Set());
    setSelectedDays(new Set());
    const dayLabel = DAYS.find((d) => d.key === dayKey)?.label ?? dayKey;
    toast.info(`${dayLabel} ${t("copy.copied")} — ${t("copy.checkDays")}`);
  };

  const pasteToTargets = () => {
    if (copiedEmployee && selectedTargets.size > 0) {
      const newEdits = { ...localEdits };
      selectedTargets.forEach((targetId) => {
        if (targetId === copiedEmployee) return;
        const targetEdits: Record<string, string> = {};
        for (const day of DAYS) {
          targetEdits[`${day.key}_start`] = getValue(copiedEmployee, `${day.key}_start`);
          targetEdits[`${day.key}_end`] = getValue(copiedEmployee, `${day.key}_end`);
          if (hasLunchBreak) {
            targetEdits[`${day.key}_break_start`] = getValue(copiedEmployee, `${day.key}_break_start`);
            targetEdits[`${day.key}_break_end`] = getValue(copiedEmployee, `${day.key}_break_end`);
          }
        }
        newEdits[targetId] = { ...newEdits[targetId], ...targetEdits };
      });
      setLocalEdits(newEdits);
      toast.success(`${t("schedule.pastedOnEmployees")} ${selectedTargets.size} ${t("copy.employees")}`);
    }
    if (copiedDay && selectedDays.size > 0 && employees) {
      const newEdits = { ...localEdits };
      employees.forEach((emp) => {
        const startVal = getValue(emp.id, `${copiedDay}_start`);
        const endVal = getValue(emp.id, `${copiedDay}_end`);
        const bsVal = hasLunchBreak ? getValue(emp.id, `${copiedDay}_break_start`) : "";
        const beVal = hasLunchBreak ? getValue(emp.id, `${copiedDay}_break_end`) : "";
        selectedDays.forEach((targetDay) => {
          if (targetDay === copiedDay) return;
          if (!newEdits[emp.id]) newEdits[emp.id] = {};
          newEdits[emp.id][`${targetDay}_start`] = startVal;
          newEdits[emp.id][`${targetDay}_end`] = endVal;
          if (hasLunchBreak) {
            newEdits[emp.id][`${targetDay}_break_start`] = bsVal;
            newEdits[emp.id][`${targetDay}_break_end`] = beVal;
          }
        });
      });
      setLocalEdits(newEdits);
      const dayLabel = DAYS.find((d) => d.key === copiedDay)?.label ?? "";
      toast.success(`${dayLabel} ${t("copy.pastedOn")} ${selectedDays.size} ${t("copy.day")}`);
    }
    cancelCopy();
  };

  const cancelCopy = () => {
    setCopiedEmployee(null);
    setCopiedDay(null);
    setSelectedTargets(new Set());
    setSelectedDays(new Set());
    setCopiedCell(null);
  };

  const setDayFerie = (dayKey: string) => {
    const current = isDayFerie(dayKey);
    setLocalFerieDays((prev) => ({ ...prev, [dayKey]: !current }));
    const dayLabel = DAYS.find((d) => d.key === dayKey)?.label ?? dayKey;
    toast.info(`${dayLabel} ${!current ? t("schedule.markHoliday") : t("schedule.unmarkHoliday")}`);
  };

  const copyCellSchedule = (empId: string, dayKey: string) => {
    setCopiedCell({ empId, dayKey });
    setCopiedEmployee(null);
    setCopiedDay(null);
    const empName = employees?.find((e) => e.id === empId) ? getDisplayName(employees.find((e) => e.id === empId)!) : "";
    const dayLabel = DAYS.find((d) => d.key === dayKey)?.label ?? dayKey;
    toast.info(`${dayLabel} ${empName} ${t("copy.copied")}`);
  };

  const pasteCellSchedule = (targetEmpId: string, targetDayKey: string) => {
    if (!copiedCell) return;
    const startVal = getValue(copiedCell.empId, `${copiedCell.dayKey}_start`);
    const endVal = getValue(copiedCell.empId, `${copiedCell.dayKey}_end`);
    const bsVal = hasLunchBreak ? getValue(copiedCell.empId, `${copiedCell.dayKey}_break_start`) : "";
    const beVal = hasLunchBreak ? getValue(copiedCell.empId, `${copiedCell.dayKey}_break_end`) : "";
    setLocalEdits((prev) => ({
      ...prev,
      [targetEmpId]: {
        ...prev[targetEmpId],
        [`${targetDayKey}_start`]: startVal,
        [`${targetDayKey}_end`]: endVal,
        ...(hasLunchBreak ? { [`${targetDayKey}_break_start`]: bsVal, [`${targetDayKey}_break_end`]: beVal } : {}),
      },
    }));
    const empName = employees?.find((e) => e.id === targetEmpId) ? getDisplayName(employees.find((e) => e.id === targetEmpId)!) : "";
    toast.success(`${t("copy.pastedTo")} ${empName}`);
    setCopiedCell(null);
  };

  const getScheduleForEmployee = (empId: string) => {
    return schedules?.find((s) => s.employee_id === empId);
  };

  const getDisplayValue = (empId: string, field: string): string => {
    if (localEdits[empId]?.[field] !== undefined) return localEdits[empId][field];
    const schedule = getScheduleForEmployee(empId);
    if (!schedule) return "";
    return (schedule as any)[field] ?? "";
  };

  const getValue = (empId: string, field: string): string => {
    if (localEdits[empId]?.[field] !== undefined) return localEdits[empId][field];
    const schedule = getScheduleForEmployee(empId);
    if (!schedule) return "";
    return (schedule as any)[field] ?? "";
  };

  // Rayons dont tout le personnel planifié est en pause au même moment, jour par jour.
  // Calculé sur la saisie en cours ; les absents (congés) et les jours fériés sont écartés.
  const isClock = (v: string) => /^\d{1,2}:\d{2}$/.test((v || "").trim());
  const breakGapDays = (hasLunchBreak && !roleChangesError ? DAYS : []).flatMap((day, dayIndex) => {
    const range = getDayRange(day.key as any);
    if (range.closed || isDayFerie(day.key)) return [];
    const date = getDayDate(currentMonday, dayIndex);
    const people = (employees ?? []).flatMap((emp) => {
      if (isOnLeave(emp.id, dayIndex)) return [];
      const s = getValue(emp.id, `${day.key}_start`);
      const e = getValue(emp.id, `${day.key}_end`);
      if (!isClock(s) || !isClock(e)) return [];
      const bs = getValue(emp.id, `${day.key}_break_start`);
      const be = getValue(emp.id, `${day.key}_break_end`);
      return buildRoleSegments(dayRoleMap[`${emp.id}__${date}`], employeeRoleAt(emp, date), s, e).map((seg) => ({
        role: seg.role,
        start: seg.start,
        end: seg.end,
        breakStart: isClock(bs) ? bs : null,
        breakEnd: isClock(be) ? be : null,
      }));
    });
    const gaps = findBreakGaps(people, { start: range.startMin, end: range.endMin });
    return gaps.length > 0 ? [{ day, date, gaps }] : [];
  });

  const getTimeInputValue = (empId: string, field: string): string => {
    const inputKey = `${empId}__${field}`;
    if (activeInput && activeInput.key === inputKey) return activeInput.raw;
    const val = getValue(empId, field);
    if (SPECIAL_KEYWORDS.includes(val.toLowerCase())) return val;
    return displayTimeBE(val);
  };

  const handleTimeBlur = (empId: string, field: string) => {
    if (!activeInput) return;
    const raw = activeInput.raw.trim();
    setActiveInput(null);
    if (!raw) {
      handleChange(empId, field, "");
      return;
    }
    if (SPECIAL_KEYWORDS.includes(raw.toLowerCase())) {
      handleChange(empId, field, raw.toUpperCase());
      return;
    }
    const stored = parseTimeBE(raw);
    // Les deux bornes de pause se saisissent indépendamment, sans durée imposée.
    handleChange(empId, field, stored);
  };

  const handleChange = (empId: string, field: string, value: string) => {
    setLocalEdits((prev) => ({
      ...prev,
      [empId]: { ...prev[empId], [field]: value },
    }));
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const promises = Object.entries(localEdits).map(async ([empId, fields]) => {
        const existing = getScheduleForEmployee(empId);
        const payload: any = { employee_id: empId, week_start: weekStr, ...fields };

        let totalMinutes = 0;
        let breakMinutes = 0;
        for (const day of DAYS) {
          const startField = `${day.key}_start`;
          const endField = `${day.key}_end`;
          const startVal = fields[startField] ?? (existing as any)?.[startField] ?? "";
          const endVal = fields[endField] ?? (existing as any)?.[endField] ?? "";
          if (startVal && endVal) {
            const [sh, sm] = startVal.split(":").map(Number);
            const [eh, em] = endVal.split(":").map(Number);
            if (!isNaN(sh) && !isNaN(eh)) {
              const dayMinutes = (eh * 60 + (em || 0)) - (sh * 60 + (sm || 0));
              totalMinutes += dayMinutes;
              const bStart = fields[`${day.key}_break_start`] ?? (existing as any)?.[`${day.key}_break_start`] ?? "";
              const bEnd = fields[`${day.key}_break_end`] ?? (existing as any)?.[`${day.key}_break_end`] ?? "";
              if (bStart && bEnd) {
                const [bsh, bsm] = bStart.split(":").map(Number);
                const [beh, bem] = bEnd.split(":").map(Number);
                if (!isNaN(bsh) && !isNaN(beh)) {
                  breakMinutes += Math.max(0, (beh * 60 + (bem || 0)) - (bsh * 60 + (bsm || 0)));
                }
              } else if (dayMinutes > 360) {
                breakMinutes += 60;
              }
            }
          }
        }
        payload.hours_modified = Math.round(((totalMinutes - breakMinutes) / 60) * 100) / 100;

        const emp = employees?.find((e) => e.id === empId);
        payload.hours_base = emp?.contract_hours ?? 36;

        if (existing) {
          const { error } = await supabase
            .from("weekly_schedules")
            .update(payload)
            .eq("id", existing.id);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from("weekly_schedules")
            .insert(payload);
          if (error) throw error;
        }
      });

      // Merge localDayComments and localFerieDays into a single set of day_comments upserts
      const allDayKeys = new Set([...Object.keys(localDayComments), ...Object.keys(localFerieDays), ...Object.keys(localDayBudgets)]);
      const commentPromises = Array.from(allDayKeys).map(async (dayKey) => {
        const existing = dayComments?.find((dc) => dc.day_key === dayKey);
        const commentVal = localDayComments[dayKey] ?? existing?.comment ?? "";
        const ferieVal = localFerieDays[dayKey] ?? existing?.is_ferie ?? false;
        const budgetVal = localDayBudgets[dayKey] ?? (existing as any)?.budget ?? "";
        if (existing) {
          const { error } = await supabase
            .from("day_comments")
            .update({ comment: commentVal, is_ferie: ferieVal, budget: budgetVal } as any)
            .eq("id", existing.id);
          if (error) throw error;
        } else if (commentVal.trim() || ferieVal || budgetVal.trim()) {
          const { error } = await supabase
            .from("day_comments")
            .insert({ week_start: weekStr, day_key: dayKey, comment: commentVal, is_ferie: ferieVal, budget: budgetVal, store_id: currentStore?.id || null } as any);
          if (error) throw error;
        }
      });

      await Promise.all([...promises, ...commentPromises]);
    },
    onSuccess: () => {
      setLocalEdits({});
      setLocalDayComments({});
      setLocalDayBudgets({});
      setLocalFerieDays({});
      queryClient.invalidateQueries({ queryKey: ["schedules", weekStr] });
      queryClient.invalidateQueries({ queryKey: ["all-schedules"] });
      queryClient.invalidateQueries({ queryKey: ["day-comments", weekStr] });
      queryClient.invalidateQueries({ queryKey: ["team-week-day-comments", weekStr] });
      toast.success(t("schedule.saved"));
    },
    onError: (err) => {
      toast.error(t("schedule.errorSaving") + ": " + (err as Error).message);
    },
  });

  const TEMPLATE_WEEK = "1970-01-05";
  const TEMPLATE_WEEK_B = "1970-01-12";
  const hasABWeeks = currentStore?.has_ab_weeks ?? false;

  const initAllMutation = useMutation({
    mutationFn: async (templateWeek?: string) => {
      const tplWeek = templateWeek || TEMPLATE_WEEK;
      if (!employees) return;
      const { data: templates } = await supabase
        .from("weekly_schedules")
        .select("*")
        .eq("week_start", tplWeek);

      const existingIds = schedules?.map((s) => s.employee_id) ?? [];
      const toCreate = employees.filter((e) => !existingIds.includes(e.id));
      const toUpdate = employees.filter((e) => existingIds.includes(e.id));

      if (toCreate.length > 0) {
        const rows = toCreate.map((e) => {
          const tpl = templates?.find((t) => t.employee_id === e.id);
          if (tpl) {
            const { id, created_at, updated_at, week_start, ...fields } = tpl as any;
            return { ...fields, employee_id: e.id, week_start: weekStr, hours_base: e.contract_hours };
          }
          return { employee_id: e.id, week_start: weekStr, hours_base: e.contract_hours };
        });
        const { error } = await supabase.from("weekly_schedules").insert(rows);
        if (error) throw error;
      }

      const updatePromises = toUpdate.map(async (e) => {
        const tpl = templates?.find((t) => t.employee_id === e.id);
        if (!tpl) return;
        const existingSchedule = schedules?.find((s) => s.employee_id === e.id);
        if (!existingSchedule) return;
        const { id, created_at, updated_at, week_start, employee_id, ...fields } = tpl as any;
        const { error } = await supabase
          .from("weekly_schedules")
          .update({ ...fields, hours_base: e.contract_hours })
          .eq("id", existingSchedule.id);
        if (error) throw error;
      });
      await Promise.all(updatePromises);

      // Multi-métiers : restituer les plages de métier mémorisées avec la semaine type.
      if (multiRolesEnabled) {
        const tplDates = weekDatesFrom(tplWeek);
        const targetDates = weekDatesFrom(weekStr);
        const { data: tplRoles } = await (supabase as any)
          .from("employee_day_roles")
          .select("employee_id, date, role, start_time, end_time")
          .in("date", tplDates);
        await (supabase as any).from("employee_day_roles").delete().in("date", targetDates);
        const roleRows = (tplRoles || [])
          .map((r: any) => {
            const idx = tplDates.indexOf(r.date);
            if (idx < 0) return null;
            return {
              employee_id: r.employee_id,
              date: targetDates[idx],
              role: r.role,
              start_time: r.start_time,
              end_time: r.end_time,
            };
          })
          .filter(Boolean);
        if (roleRows.length > 0) {
          const { error } = await (supabase as any).from("employee_day_roles").insert(roleRows);
          if (error) throw error;
        }
      }
      return tplWeek;

    },
    onSuccess: (tplWeek) => {
      queryClient.invalidateQueries({ queryKey: ["schedules", weekStr] });
      queryClient.invalidateQueries({ queryKey: ["employee-day-roles"] });
      queryClient.invalidateQueries({ queryKey: ["team-day-roles"] });

      if (tplWeek === TEMPLATE_WEEK_B) {
        toast.success(t("schedule.templateBApplied" as any));
      } else if (hasABWeeks) {
        toast.success(t("schedule.templateAApplied" as any));
      } else {
        toast.success(t("schedule.templateApplied"));
      }
    },
  });

  const copyPreviousWeekMutation = useMutation({
    mutationFn: async () => {
      if (!employees) return;
      const previousMonday = addWeeks(currentMonday, -1);
      const previousWeekStr = formatWeekDate(previousMonday);

      const { data: prevSchedules, error } = await supabase
        .from("weekly_schedules")
        .select("*")
        .eq("week_start", previousWeekStr);
      if (error) throw error;
      if (!prevSchedules || prevSchedules.length === 0) {
        toast.warning(t("schedule.noPrevWeek"));
        return;
      }

      const newEdits = { ...localEdits };
      const dayFields = DAYS.flatMap((d) => [`${d.key}_start`, `${d.key}_end`, `${d.key}_break_start`, `${d.key}_break_end`]);

      prevSchedules.forEach((prev) => {
        const emp = employees.find((e) => e.id === prev.employee_id);
        if (!emp) return;
        const edits: Record<string, string> = {};
        dayFields.forEach((field) => {
          edits[field] = (prev as any)[field] ?? "";
        });
        newEdits[prev.employee_id] = { ...newEdits[prev.employee_id], ...edits };
      });

      setLocalEdits(newEdits);
    },
    onSuccess: () => {
      toast.success(t("schedule.prevWeekCopied"));
    },
    onError: (err) => {
      toast.error("Error: " + (err as Error).message);
    },
  });

  const copyPreviousWeekForEmployee = async (empId: string) => {
    try {
      const previousMonday = addWeeks(currentMonday, -1);
      const previousWeekStr = formatWeekDate(previousMonday);

      const { data: prevSchedules, error } = await supabase
        .from("weekly_schedules")
        .select("*")
        .eq("week_start", previousWeekStr)
        .eq("employee_id", empId)
        .maybeSingle();

      if (error) throw error;
      if (!prevSchedules) {
        toast.warning(t("schedule.noPrevWeek"));
        return;
      }

      const dayFields = DAYS.flatMap((d) => [`${d.key}_start`, `${d.key}_end`, `${d.key}_break_start`, `${d.key}_break_end`]);
      const edits: Record<string, string> = {};
      dayFields.forEach((field) => {
        edits[field] = (prevSchedules as any)[field] ?? "";
      });

      setLocalEdits((prev) => ({
        ...prev,
        [empId]: { ...prev[empId], ...edits },
      }));

      const empName = employees?.find((e) => e.id === empId) ? getDisplayName(employees.find((e) => e.id === empId)!) : "";
      toast.success(`${t("schedule.prevWeekCopiedFor")} ${empName}`);
    } catch (err) {
      toast.error("Error: " + (err as Error).message);
    }
  };

  const notifyTeamMutation = useMutation({
    mutationFn: async () => {
      const count = await notifyTeamWeek({
        weekStart: weekStr,
        storeId: currentStore?.id,
        employees: employees ?? [],
        schedules: schedules ?? [],
      });
      return count;
    },
    onSuccess: (count) => {
      if (count === 0) {
        toast.info(t("schedule.notifyNone" as any));
      } else {
        toast.success(t("schedule.notifySuccess" as any).replace("{n}", String(count)));
      }
    },
    onError: (err) => {
      toast.error(t("schedule.errorSaving") + ": " + (err as Error).message);
    },
  });

  const resetWeekMutation = useMutation({
    mutationFn: async () => {
      if (!schedules || schedules.length === 0) return;
      const updates: any = {};
      for (const day of DAYS) {
        updates[`${day.key}_start`] = null;
        updates[`${day.key}_end`] = null;
        updates[`${day.key}_break_start`] = null;
        updates[`${day.key}_break_end`] = null;
      }
      updates["hours_modified"] = 0;
      const visibleIds = new Set((employees ?? []).map((e) => e.id));
      const ids = schedules
        .filter((s) => visibleIds.has(s.employee_id))
        .map((s) => s.id);
      if (ids.length === 0) return;
      const { error } = await supabase
        .from("weekly_schedules")
        .update(updates)
        .eq("week_start", weekStr)
        .in("id", ids);
      if (error) throw error;
    },
    onSuccess: () => {
      setLocalEdits({});
      setLocalDayComments({});
      setLocalFerieDays({});
      queryClient.invalidateQueries({ queryKey: ["schedules", weekStr] });
      queryClient.invalidateQueries({ queryKey: ["all-schedules"] });
      queryClient.invalidateQueries({ queryKey: ["day-comments", weekStr] });
      queryClient.invalidateQueries({ queryKey: ["team-week-day-comments", weekStr] });
      setResetDialogOpen(false);
      toast.success(t("schedule.resetSuccess" as any));
    },
    onError: (err) => {
      toast.error(t("schedule.errorSaving") + ": " + (err as Error).message);
    },
  });

  const saveAsTemplateMutation = useMutation({
    mutationFn: async (templateWeek?: string) => {
      const tplWeek = templateWeek || TEMPLATE_WEEK;
      if (!employees || !schedules) return;
      await supabase.from("weekly_schedules").delete().eq("week_start", tplWeek);
      const rows = schedules.map((s) => {
        const { id, created_at, updated_at, week_start, ...fields } = s as any;
        return { ...fields, week_start: tplWeek };
      });
      if (rows.length > 0) {
        const { error } = await supabase.from("weekly_schedules").insert(rows);
        if (error) throw error;
      }

      // Multi-métiers : mémoriser aussi les plages de métier de la semaine affichée.
      if (multiRolesEnabled) {
        const tplDates = weekDatesFrom(tplWeek);
        const sourceDates = weekDatesFrom(weekStr);
        await (supabase as any).from("employee_day_roles").delete().in("date", tplDates);
        const roleRows = (dayRoles || [])
          .map((r) => {
            const idx = sourceDates.indexOf(r.date);
            if (idx < 0) return null;
            return {
              employee_id: r.employee_id,
              date: tplDates[idx],
              role: r.role,
              start_time: r.start_time ?? null,
              end_time: r.end_time ?? null,
            };
          })
          .filter(Boolean);
        if (roleRows.length > 0) {
          const { error } = await (supabase as any).from("employee_day_roles").insert(roleRows);
          if (error) throw error;
        }
      }

      return tplWeek;
    },
    onSuccess: (tplWeek) => {
      if (tplWeek === TEMPLATE_WEEK_B) {
        toast.success(t("schedule.templateBSaved" as any));
      } else if (hasABWeeks) {
        toast.success(t("schedule.templateASaved" as any));
      } else {
        toast.success(t("schedule.templateSaved"));
      }
    },
    onError: (err) => {
      toast.error("Error: " + (err as Error).message);
    },
  });

  // Detect which template matches current week
  const detectedTemplate = useMemo(() => {
    if (!hasABWeeks || !schedules || schedules.length === 0) return null;
    const dayFields = DAY_KEYS.flatMap((d) => [`${d}_start`, `${d}_end`]);

    const matchScore = (templates: any[] | undefined) => {
      if (!templates || templates.length === 0) return 0;
      let matched = 0;
      let total = 0;
      for (const sched of schedules) {
        const tpl = templates.find((t: any) => t.employee_id === sched.employee_id);
        if (!tpl) continue;
        for (const f of dayFields) {
          const sv = (sched as any)[f] || "";
          const tv = (tpl as any)[f] || "";
          if (sv || tv) { total++; if (sv === tv) matched++; }
        }
      }
      return total > 0 ? matched / total : 0;
    };

    const scoreA = matchScore(templatesA);
    const scoreB = matchScore(templatesB);
    if (scoreA > 0.8 && scoreA > scoreB) return "A";
    if (scoreB > 0.8 && scoreB > scoreA) return "B";
    return null;
  }, [hasABWeeks, schedules, templatesA, templatesB]);

  const hasEdits = Object.keys(localEdits).length > 0 || Object.keys(localDayComments).length > 0 || Object.keys(localDayBudgets).length > 0;

  const weekLabel = formatDateLongBE(currentMonday);

  const endOfWeek = addWeeks(currentMonday, 1);
  endOfWeek.setDate(endOfWeek.getDate() - 2);
  const weekEndLabel = formatDateMonthBE(endOfWeek);

  const isCopyMode = copiedEmployee !== null || copiedDay !== null;
  const isCellCopyMode = copiedCell !== null;

  const someoneHasSecondaryRoles = employees.some(
    (e) => ((((e as any).secondary_roles as string[] | null) || []).filter((r) => r && r !== e.role).length > 0)
  );

  return (
    <div className="space-y-4">
      {!multiRolesEnabled && someoneHasSecondaryRoles && (
        <div className="rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
          {t("schedule.multiRolesOff" as any)}
        </div>
      )}
      {currentStore?.id && <LastYearMemory storeId={currentStore.id} monday={currentMonday} />}
      {/* Week navigation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <WeekNavigator
            offset={weekOffset}
            onChange={setWeekOffset}
            onBeforeChange={() => { setLocalEdits({}); setLocalDayComments({}); cancelCopy(); }}
            rightLabel={hasABWeeks && detectedTemplate ? (
              <span className={`ml-1.5 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                detectedTemplate === "A" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" : "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300"
              }`}>
                {t("schedule.week" as any)} {detectedTemplate}
              </span>
            ) : null}
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {currentStore && !isDirection && <ScheduleBackup compact storeId={currentStore.id} storeName={currentStore.name} />}
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5 mr-1" /> {t("action.print")}
          </Button>
          {hasABWeeks ? (
            <>
              <Button variant="outline" size="sm" onClick={() => saveAsTemplateMutation.mutate(TEMPLATE_WEEK)} disabled={!schedules?.length}>
                <Copy className="h-3.5 w-3.5 mr-1" /> {t("schedule.saveTemplateA" as any)}
              </Button>
              <Button variant="outline" size="sm" onClick={() => saveAsTemplateMutation.mutate(TEMPLATE_WEEK_B)} disabled={!schedules?.length}>
                <Copy className="h-3.5 w-3.5 mr-1" /> {t("schedule.saveTemplateB" as any)}
              </Button>
              <Button variant="outline" size="sm" onClick={() => initAllMutation.mutate(TEMPLATE_WEEK)}>
                <ClipboardPaste className="h-3.5 w-3.5 mr-1" /> {t("schedule.applyTemplateA" as any)}
              </Button>
              <Button variant="outline" size="sm" onClick={() => initAllMutation.mutate(TEMPLATE_WEEK_B)}>
                <ClipboardPaste className="h-3.5 w-3.5 mr-1" /> {t("schedule.applyTemplateB" as any)}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => saveAsTemplateMutation.mutate(TEMPLATE_WEEK)} disabled={!schedules?.length}>
                <Copy className="h-3.5 w-3.5 mr-1" /> {t("schedule.saveTemplate")}
              </Button>
              <Button variant="outline" size="sm" onClick={() => initAllMutation.mutate(TEMPLATE_WEEK)}>
                <ClipboardPaste className="h-3.5 w-3.5 mr-1" /> {t("schedule.applyTemplate")}
              </Button>
            </>
          )}
          <Button variant="outline" size="sm" onClick={() => copyPreviousWeekMutation.mutate()}>
            <ChevronLeft className="h-3.5 w-3.5 mr-1" /> {t("schedule.copyPrevWeek")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => notifyTeamMutation.mutate()}
            disabled={hasEdits || notifyTeamMutation.isPending || !schedules || schedules.length === 0}
            title={hasEdits ? t("schedule.notifyTeamHint" as any) : t("schedule.notifyTeam" as any)}
          >
            <Bell className="h-3.5 w-3.5 mr-1" /> {t("schedule.notifyTeam" as any)}
          </Button>
          {currentStore?.id && <WeekReviewButton storeId={currentStore.id} monday={currentMonday} />}
          {currentStore?.has_shift_swaps && currentStore?.id && <ShiftSwapManager storeId={currentStore.id} />}
          {currentStore?.has_shift_swaps && currentStore?.id && <HourRequestManager storeId={currentStore.id} />}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setResetDialogOpen(true)}
            disabled={!schedules || schedules.length === 0}
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1" /> {t("schedule.reset" as any)}
          </Button>
          <Button size="sm" disabled={!hasEdits || saveMutation.isPending} onClick={() => saveMutation.mutate()}>
            <Save className="h-3.5 w-3.5 mr-1" />
            {saveMutation.isPending ? t("action.saving") : t("action.save")}
          </Button>
        </div>
      </div>

      {/* Copy-paste toolbar */}
      {isCopyMode && (
        <div className="flex items-center gap-3 p-3 rounded-lg border border-accent bg-accent/10">
          <ClipboardPaste className="h-4 w-4 text-accent-foreground" />
          <span className="text-sm font-medium">
            {copiedEmployee && `${employees?.find((e) => e.id === copiedEmployee) ? getDisplayName(employees.find((e) => e.id === copiedEmployee)!) : ""} ${t("copy.copied")}`}
            {copiedDay && `${DAYS.find((d) => d.key === copiedDay)?.label} ${t("copy.copied")}`}
            {" — "}
            {copiedEmployee && `${t("copy.checkTargets")} (${selectedTargets.size} ${t("copy.selected")})`}
            {copiedDay && `${t("copy.checkDays")} (${selectedDays.size} ${t("copy.selected")})`}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <Button
              size="sm"
              onClick={pasteToTargets}
              disabled={(copiedEmployee && selectedTargets.size === 0) || (copiedDay && selectedDays.size === 0) ? true : false}
            >
              <ClipboardPaste className="h-3.5 w-3.5 mr-1" /> {t("action.paste")}
            </Button>
            <Button size="sm" variant="ghost" onClick={cancelCopy}>
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Alerte : rayon sans personne pendant les pauses */}
      {roleChangesError && <p role="alert" className="text-destructive">{roleChangesError.message}</p>}
      {breakGapDays.length > 0 && (
        <div className="no-print print:hidden rounded-lg border border-warning/40 bg-warning/10 p-2" data-testid="break-gap-alert">
          <div className="flex items-center gap-1.5 text-xs font-medium text-warning mb-1">
            <AlertTriangle className="h-3.5 w-3.5" />
            {t("coverage.breakGapTitle" as any)}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[11px]">
            {breakGapDays.map(({ day, date, gaps }) => (
              <div key={day.key}>
                <span className="font-semibold">{day.label} {date.slice(8, 10)}/{date.slice(5, 7)}</span>
                <span className="text-muted-foreground">
                  {" · "}
                  {gaps
                    .map((g) => `${t(`role.${g.role}.plural` as any) || t(`role.${g.role}` as any) || g.role} ${g.ranges.map((r) => `${formatTimeBE(toTime(r.start))}–${formatTimeBE(toTime(r.end))}`).join(", ")}`)
                    .join(" · ")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Schedule grid */}
      <div className="kpi-card overflow-hidden">
        <div className="overflow-auto max-h-[75vh]">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="border-b">
                <th className="pt-1 pb-1 pr-2 text-left font-semibold text-muted-foreground sticky left-0 top-0 bg-card z-30 min-w-[90px] max-w-[110px]">
                  {t("schedule.seller")}
                </th>
                {DAYS.map((day) => {
                  const ferie = isDayFerie(day.key);
                  return (
                  <th key={day.key} colSpan={2} className={`sticky top-0 z-20 pt-1 pb-1 text-center font-semibold min-w-[80px] ${ferie ? "bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900" : "bg-card text-muted-foreground"}`}>
                    <div className="flex items-center justify-center gap-1">
                      {copiedDay !== null && copiedDay !== day.key && (
                        <Checkbox
                          checked={selectedDays.has(day.key)}
                          onCheckedChange={() => toggleDay(day.key)}
                          className="mr-1"
                        />
                      )}
                      <span>{day.label} {(() => { const d = new Date(currentMonday); d.setDate(d.getDate() + DAY_KEYS.indexOf(day.key as any)); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`; })()}</span>
                      {!isCopyMode && (
                        <>
                          <button
                            onClick={() => copyDaySchedule(day.key)}
                            className="ml-1 p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                            title={`${t("action.copy")} ${day.label}`}
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => setDayFerie(day.key)}
                            className={`p-0.5 rounded transition-colors ${ferie ? "bg-destructive/20 text-destructive" : "hover:bg-destructive/20 text-muted-foreground hover:text-destructive"}`}
                            title={`${t("schedule.holiday")} ${day.label}`}
                          >
                            <Flag className="h-3 w-3" />
                          </button>
                        </>
                      )}
                      {copiedDay === day.key && (
                        <span className="ml-1 text-xs text-primary font-normal">{t("copy.source")}</span>
                      )}
                    </div>
                    {currentStore?.has_weather && !ferie && (
                      <div><WeatherBadge data={weather} date={new Date(getDayDate(currentMonday, DAY_KEYS.indexOf(day.key as any)) + "T00:00:00")} /></div>
                    )}
                    {ferie && (
                      <div className="mt-1 text-[9px] font-bold uppercase tracking-wider">
                        <Flag className="h-2.5 w-2.5 inline mr-0.5" />
                        {t("schedule.holiday")}
                      </div>
                    )}
                  </th>
                  );
                })}
                <th className="sticky top-0 z-20 bg-card pt-1 pb-1 text-center font-semibold text-muted-foreground min-w-[40px]">{t("schedule.total")}</th>
              </tr>
              {/* Budget row (option magasin) */}
              {currentStore?.has_budget && (
                <tr className="border-b bg-muted/30 print:hidden">
                  <td className="py-1 pr-2 sticky left-0 bg-muted/30 z-10">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Wallet className="h-3 w-3" />
                      <span>{t("schedule.budget" as any)}</span>
                    </div>
                  </td>
                  {DAYS.map((day) => {
                    const saved = (dayComments?.find((dc) => dc.day_key === day.key) as any)?.budget ?? "";
                    const raw = localDayBudgets[day.key] ?? saved;
                    const value = budgetFocus[day.key] ? raw : raw.trim() ? formatAmountBE(raw) : "";
                    return (
                      <td key={day.key + "-budget"} colSpan={2} className="py-1 px-0">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={value}
                          onChange={(e) => setLocalDayBudgets((prev) => ({ ...prev, [day.key]: e.target.value }))}
                          onFocus={() => setBudgetFocus((prev) => ({ ...prev, [day.key]: true }))}
                          onBlur={() => {
                            setBudgetFocus((prev) => ({ ...prev, [day.key]: false }));
                            const n = parseAmount(raw);
                            if (n !== null) {
                              const formatted = formatAmountBE(n);
                              if (formatted !== raw) setLocalDayBudgets((prev) => ({ ...prev, [day.key]: formatted }));
                            }
                          }}
                          placeholder="—"
                          className={`w-full px-0.5 py-0.5 text-[10px] text-center rounded border focus:outline-none focus:ring-1 focus:ring-accent font-mono-data ${
                            raw.trim() ? "bg-accent/15 font-semibold border-accent/30" : "bg-background"
                          }`}
                        />
                      </td>
                    );
                  })}
                  <td className="text-center text-[11px] font-mono-data font-medium">
                    {(() => {
                      const sum = DAYS.reduce((acc, day) => {
                        const saved = (dayComments?.find((dc) => dc.day_key === day.key) as any)?.budget ?? "";
                        const n = parseAmount(String(localDayBudgets[day.key] ?? saved));
                        return acc + (n ?? 0);
                      }, 0);
                      return sum ? formatAmountBE(sum) : "—";
                    })()}
                  </td>
                </tr>
              )}
              {/* Day comments row */}
              <tr className="border-b bg-muted/30">
                <td className="py-1 pr-2 sticky left-0 bg-muted/30 z-10">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MessageSquare className="h-3 w-3" />
                    <span>{t("schedule.notes")}</span>
                  </div>
                </td>
                {DAYS.map((day) => {
                  const savedComment = dayComments?.find((dc) => dc.day_key === day.key)?.comment ?? "";
                  const value = localDayComments[day.key] ?? savedComment;
                  return (
                    <td key={day.key + "-comment"} colSpan={2} className="py-1 px-0">
                      <input
                        type="text"
                        value={value}
                        onChange={(e) => setLocalDayComments((prev) => ({ ...prev, [day.key]: e.target.value }))}
                        placeholder="—"
                        className={`w-full px-0.5 py-0.5 text-[10px] text-center rounded border focus:outline-none focus:ring-1 focus:ring-accent ${
                          value.trim() ? "bg-warning/15 text-warning font-semibold border-warning/30" : "bg-background"
                        }`}
                      />
                    </td>
                  );
                })}
                <td></td>
              </tr>
              <tr className="border-b">
                <th className="pb-1 sticky left-0 bg-card z-10"></th>
                {DAYS.map((day) => (
                  <th key={day.key + "-sub"} colSpan={2} className="pb-1 text-center">
                    <span className="text-xs text-muted-foreground">{t("schedule.startEnd")}</span>
                  </th>
                ))}
                <th></th>
              </tr>
            </thead>
            <DndContext sensors={dndSensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={employees?.map((e) => e.id) ?? []} strategy={verticalListSortingStrategy}>
            <tbody>
              {isLoading ? (
                <tr>
                   <td colSpan={16} className="py-8 text-center text-muted-foreground">
                    {t("schedule.loading")}
                  </td>
                </tr>
              ) : employees?.length === 0 ? (
                <tr>
                  <td colSpan={16} className="py-8 text-center text-muted-foreground">
                    {t("schedule.noEmployee")}
                  </td>
                </tr>
              ) : (
                employees?.map((emp, idx) => {
                  let totalMinutes = 0;
                  let breakMinutes = 0;
                  for (const day of DAYS) {
                    const s = getValue(emp.id, `${day.key}_start`);
                    const e = getValue(emp.id, `${day.key}_end`);
                    if (s && e) {
                      const [sh, sm] = s.split(":").map(Number);
                      const [eh, em] = e.split(":").map(Number);
                      if (!isNaN(sh) && !isNaN(eh)) {
                        const dayMinutes = (eh * 60 + (em || 0)) - (sh * 60 + (sm || 0));
                        totalMinutes += dayMinutes;
                        const bs = getValue(emp.id, `${day.key}_break_start`);
                        const be = getValue(emp.id, `${day.key}_break_end`);
                        if (bs && be) {
                          const [bsh, bsm] = bs.split(":").map(Number);
                          const [beh, bem] = be.split(":").map(Number);
                          if (!isNaN(bsh) && !isNaN(beh)) {
                            breakMinutes += Math.max(0, (beh * 60 + (bem || 0)) - (bsh * 60 + (bsm || 0)));
                          }
                        } else if (dayMinutes > 360) {
                          breakMinutes += 60;
                        }
                      }
                    }
                  }
                  const totalH = Math.round(((totalMinutes - breakMinutes) / 60) * 10) / 10;
                  const diff = totalH - emp.contract_hours;

                  const empColors = getRoleColors(emp.role);
                  const deptColor = DEPT_COLORS[emp.role]
                    ? { bg: empColors.editorBg, border: empColors.borderL }
                    : { bg: "", border: "border-l-muted" };
                  let leaveDays = 0;
                  for (let di = 0; di < DAYS.length; di++) {
                    if (isOnLeave(emp.id, di)) leaveDays++;
                  }
                  const isUnderstaffed = leaveDays === 0 && totalH > 0 && totalH < emp.contract_hours;
                  const isSource = copiedEmployee === emp.id;
                  const isFirstOfRole = idx > 0 && employees![idx - 1].role !== emp.role;

                  return (
                    <SortableTr
                      key={emp.id}
                      id={emp.id}
                      disabled={isDirection}
                      className={`border-b border-border/50 border-l-4 ${deptColor.border} ${isFirstOfRole ? "border-t-4 border-t-foreground/25" : ""} ${isUnderstaffed ? "bg-destructive/10" : isSource ? "bg-primary/10" : deptColor.bg}`}
                    >
                    {({ attributes, listeners, isDragging }) => (
                    <>
                      <td className={`py-0.5 pr-1 sticky left-0 z-10 ${isUnderstaffed ? "bg-destructive/10" : isSource ? "bg-primary/10" : deptColor.bg}`}>
                        <div className="flex items-center gap-2">
                          {!isDirection && (
                            <button
                              type="button"
                              {...attributes}
                              {...listeners}
                              className="p-0.5 -ml-1 rounded text-muted-foreground/50 hover:text-foreground hover:bg-muted cursor-grab active:cursor-grabbing touch-none no-print"
                              title={t("schedule.dragHint" as any)}
                              aria-label={t("schedule.dragHint" as any)}
                            >
                              <GripVertical className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {copiedEmployee !== null && !isSource && (
                            <Checkbox
                              checked={selectedTargets.has(emp.id)}
                              onCheckedChange={() => toggleTarget(emp.id)}
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="font-medium flex items-center gap-1">
                              {getDisplayName(emp)}
                              {(emp as any).is_cadre && (
                                <span className="text-[9px] px-1 py-0 rounded border border-border text-muted-foreground font-normal">
                                  {t("employee.cadreBadge" as any)}
                                </span>
                              )}
                              {!isCopyMode && (
                                <button
                                  onClick={() => copyPreviousWeekForEmployee(emp.id)}
                                  className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                                  title={`${t("schedule.copyPrevWeek")} ${getDisplayName(emp)}`}
                                >
                                  <History className="h-3 w-3" />
                                </button>
                              )}
                              {isSource && <span className="text-xs text-primary">{t("copy.source")}</span>}
                            </div>
                            <div className="text-[9px] text-muted-foreground font-mono-data">{emp.contract_hours}h {t("schedule.contract")}</div>
                          </div>
                        </div>
                      </td>
                      {DAYS.map((day, dayIndex) => {
                        const leaveType = isOnLeave(emp.id, dayIndex);
                        const ferieDay = isDayFerie(day.key);
                        if (leaveType) {
                          return (
                            <td key={`${day.key}-leave`} colSpan={2} className={`py-0.5 px-0.5 text-center ${ferieDay ? "bg-gray-100 dark:bg-gray-800/50" : ""}`}>
                              <span className="inline-block px-1.5 py-0.5 text-[10px] font-semibold rounded bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300">
                                {t(`leave.${leaveType}.short` as any)}
                              </span>
                            </td>
                          );
                        }
                        const startVal = getValue(emp.id, `${day.key}_start`);
                        const endVal = getValue(emp.id, `${day.key}_end`);
                        const hasValue = !!(startVal || endVal);
                        const isCellSource = copiedCell?.empId === emp.id && copiedCell?.dayKey === day.key;
                        const showPaste = isCellCopyMode && !isCellSource;
                        const isRoulement = startVal?.toLowerCase() === "roulement" || endVal?.toLowerCase() === "roulement";
                        return (
                          <td key={`${day.key}-cell`} colSpan={2} className={`py-0.5 px-0.5 ${isRoulement ? "bg-muted/60" : isCellSource ? "bg-primary/10" : ferieDay ? "bg-muted/50" : ""}`}>
                            {ferieDay ? (
                              <div className="flex items-center justify-center py-1">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-900 dark:bg-gray-100 text-[9px] font-bold text-white dark:text-gray-900 uppercase tracking-wide">
                                  <Flag className="h-2.5 w-2.5" />{t("schedule.holiday")}
                                </span>
                              </div>
                            ) : isDirection ? (
                              /* Direction mode: single location select */
                              <div className="flex items-center gap-0.5">
                                <select
                                  value={getDisplayValue(emp.id, `${day.key}_start`)}
                                  onChange={(e) => {
                                    handleChange(emp.id, `${day.key}_start`, e.target.value);
                                    handleChange(emp.id, `${day.key}_end`, "");
                                  }}
                                  className="flex-1 min-w-0 px-1 py-1 text-xs rounded border bg-background focus:outline-none focus:ring-1 focus:ring-accent text-center appearance-none cursor-pointer"
                                >
                                  <option value="">—</option>
                                  {locationOptions.map((opt) => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                  ))}
                                </select>
                                {!isCopyMode && !isCellCopyMode && hasValue && (
                                  <button
                                    onClick={() => copyCellSchedule(emp.id, day.key)}
                                    className="p-0.5 rounded hover:bg-muted text-muted-foreground/50 hover:text-foreground transition-colors shrink-0"
                                    title={t("action.copy")}
                                  >
                                    <Copy className="h-3 w-3" />
                                  </button>
                                )}
                                {showPaste && (
                                  <button
                                    onClick={() => pasteCellSchedule(emp.id, day.key)}
                                    className="p-0.5 rounded bg-accent/20 text-accent hover:bg-accent/30 transition-colors shrink-0"
                                    title={t("action.paste")}
                                  >
                                    <ClipboardPaste className="h-3 w-3" />
                                  </button>
                                )}
                                {isCellSource && (
                                  <button
                                    onClick={cancelCopy}
                                    className="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors shrink-0"
                                    title={t("action.cancel")}
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            ) : (
                              /* Normal mode: two time text inputs */
                              <div className="flex items-center gap-0.5">
                              <input
                                type="text"
                                value={getTimeInputValue(emp.id, `${day.key}_start`)}
                                onFocus={() => setActiveInput({ key: `${emp.id}__${day.key}_start`, raw: getTimeInputValue(emp.id, `${day.key}_start`) })}
                                onChange={(e) => setActiveInput({ key: `${emp.id}__${day.key}_start`, raw: e.target.value })}
                                onBlur={() => handleTimeBlur(emp.id, `${day.key}_start`)}
                                placeholder="—"
                                className="flex-1 min-w-0 px-0 py-0.5 text-[11px] rounded border bg-background focus:outline-none focus:ring-1 focus:ring-accent font-mono-data text-center"
                              />
                              <input
                                type="text"
                                value={getTimeInputValue(emp.id, `${day.key}_end`)}
                                onFocus={() => setActiveInput({ key: `${emp.id}__${day.key}_end`, raw: getTimeInputValue(emp.id, `${day.key}_end`) })}
                                onChange={(e) => setActiveInput({ key: `${emp.id}__${day.key}_end`, raw: e.target.value })}
                                onBlur={() => handleTimeBlur(emp.id, `${day.key}_end`)}
                                placeholder="—"
                                className="flex-1 min-w-0 px-0 py-0.5 text-[11px] rounded border bg-background focus:outline-none focus:ring-1 focus:ring-accent font-mono-data text-center"
                              />
                              {!isCopyMode && !isCellCopyMode && hasValue && (
                                <button
                                  onClick={() => copyCellSchedule(emp.id, day.key)}
                                  className="p-0.5 rounded hover:bg-muted text-muted-foreground/50 hover:text-foreground transition-colors shrink-0"
                                  title={t("action.copy")}
                                >
                                  <Copy className="h-3 w-3" />
                                </button>
                              )}
                              {showPaste && (
                                <button
                                  onClick={() => pasteCellSchedule(emp.id, day.key)}
                                  className="p-0.5 rounded bg-accent/20 text-accent hover:bg-accent/30 transition-colors shrink-0"
                                  title={t("action.paste")}
                                >
                                  <ClipboardPaste className="h-3 w-3" />
                                </button>
                              )}
                              {isCellSource && (
                                <button
                                  onClick={cancelCopy}
                                  className="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors shrink-0"
                                  title={t("action.cancel")}
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                            )}
                            {hasLunchBreak && !ferieDay && !isDirection && !isRoulement && (
                              <div className="flex items-center gap-0.5 mt-0.5" title={t("schedule.break" as any)}>
                                <input
                                  type="text"
                                  value={getTimeInputValue(emp.id, `${day.key}_break_start`)}
                                  onFocus={() => setActiveInput({ key: `${emp.id}__${day.key}_break_start`, raw: getTimeInputValue(emp.id, `${day.key}_break_start`) })}
                                  onChange={(e) => setActiveInput({ key: `${emp.id}__${day.key}_break_start`, raw: e.target.value })}
                                  onBlur={() => handleTimeBlur(emp.id, `${day.key}_break_start`)}
                                  placeholder={t("schedule.break" as any)}
                                  className="flex-1 min-w-0 px-0 py-0 text-[10px] rounded border border-dashed bg-muted/30 focus:outline-none focus:ring-1 focus:ring-accent font-mono-data text-center text-muted-foreground"
                                />
                                <input
                                  type="text"
                                  value={getTimeInputValue(emp.id, `${day.key}_break_end`)}
                                  onFocus={() => setActiveInput({ key: `${emp.id}__${day.key}_break_end`, raw: getTimeInputValue(emp.id, `${day.key}_break_end`) })}
                                  onChange={(e) => setActiveInput({ key: `${emp.id}__${day.key}_break_end`, raw: e.target.value })}
                                  onBlur={() => handleTimeBlur(emp.id, `${day.key}_break_end`)}
                                  placeholder={t("schedule.break" as any)}
                                  className="flex-1 min-w-0 px-0 py-0 text-[10px] rounded border border-dashed bg-muted/30 focus:outline-none focus:ring-1 focus:ring-accent font-mono-data text-center text-muted-foreground"
                                />
                              </div>
                            )}
                            {employeeRoleAt(emp, getDayDate(currentMonday, dayIndex)) !== emp.role && (
                              <div className="text-[9px] font-medium text-center" title={t(`role.${employeeRoleAt(emp, getDayDate(currentMonday, dayIndex))}` as any)}>
                                {t(`role.${employeeRoleAt(emp, getDayDate(currentMonday, dayIndex))}.short` as any)}
                              </div>
                            )}
                            {(() => {
                              const secondaries = (((emp as any).secondary_roles as string[] | null) || [])
                                .filter((r) => r && r !== emp.role)
                                .filter((r) => currentStore?.has_two_floors === true || !(FLOOR_ROLE_KEYS as readonly string[]).includes(r));
                              if (!multiRolesEnabled || secondaries.length === 0 || ferieDay || isDirection || !hasValue || isRoulement) return null;
                              const dayDate = getDayDate(currentMonday, dayIndex);
                              const isTime = (v: string | null) => !!v && /^\d{1,2}:\d{2}$/.test(v);
                              if (!isTime(startVal) || !isTime(endVal)) return null;
                              return (
                                <DayRoleEditor
                                  rows={dayRoleMap[`${emp.id}__${dayDate}`]}
                                  mainRole={employeeRoleAt(emp, dayDate)}
                                  secondaries={secondaries}
                                  shiftStart={startVal}
                                  shiftEnd={endVal}
                                  onSave={(ranges) => saveDayRanges(emp.id, dayIndex, ranges)}
                                />
                              );
                            })()}

                          </td>

                        );
                      })}
                      <td className="py-0.5 text-center">
                        <span className="font-mono-data font-medium text-[11px]">{totalH || "—"}</span>
                        {totalH > 0 && diff !== 0 && (
                          <div className={`text-[9px] ${diff > 0 ? "text-warning" : "text-destructive"}`}>
                            {diff > 0 ? "+" : ""}{diff}h
                          </div>
                        )}
                      </td>
                    </>
                    )}
                    </SortableTr>
                  );
                })
              )}
            </tbody>
            </SortableContext>
            </DndContext>
          </table>
        </div>
      </div>
      <AlertDialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("schedule.resetConfirmTitle" as any)}</AlertDialogTitle>
            <AlertDialogDescription>{t("schedule.resetConfirmDesc" as any)}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={resetWeekMutation.isPending}>
              {t("action.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => resetWeekMutation.mutate()}
              disabled={resetWeekMutation.isPending}
            >
              {resetWeekMutation.isPending ? t("action.saving") : t("action.validate")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
