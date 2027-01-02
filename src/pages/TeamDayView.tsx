import { useDatedEmployees } from "@/hooks/useEmployeeRoles";
import { employeeRoleAt } from "@/lib/employee-roles";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AlertTriangle, Flag, MapPin, MessageSquare, Palmtree, Printer, Save, Users } from "lucide-react";
import { WeekNavigator } from "@/components/WeekNavigator";
import HourlyGrid, { type HourlyGridHandle } from "@/components/team-day/HourlyGrid";
import { FnacHeader } from "@/components/FnacHeader";
import { RotateHint } from "@/components/RotateHint";
import { useState, useRef, useCallback, useMemo } from "react";
import { groupDayRoles, buildRoleSegments, splitHoursByRole, toMin, type DayRoleRow } from "@/lib/day-roles";

import { Button } from "@/components/ui/button";
import { formatDateBE, formatTimeBE, formatLocalDate, getDisplayName, formatAmountBE } from "@/lib/format";
import { useAuth } from "@/hooks/useAuth";
import { Wallet } from "lucide-react";
import { computeNetHours } from "@/lib/hours";
import { findBreakGaps } from "@/lib/coverage";
import { useStore } from "@/hooks/useStore";
import { useWeather, WeatherBadge } from "@/lib/weather";
import { useStoreEmployees } from "@/hooks/useStoreEmployees";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useI18n } from "@/lib/i18n";

const ROLE_ORDER = ["responsable", "technique", "editorial", "stock", "caisse", "stagiaire"];
const DAY_KEYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

function timeToMinutes(t: string | null): number {
  if (!t) return 0;
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
}

function minutesToTime(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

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

function formatDateISO(date: Date): string {
  return formatLocalDate(date);
}

function getDayKeyFromDate(date: Date): string {
  const jsDay = date.getDay();
  const idx = jsDay === 0 ? 6 : jsDay - 1;
  return DAY_KEYS[idx];
}

// Une vraie heure encodée (HH:MM) — tout le reste est un code texte
function isTimeValue(v: string | null | undefined): boolean {
  return !!v && /^\d{1,2}:\d{2}$/.test(v.trim());
}

// Codes signifiant « jour non travaillé » (WV = weekverlof, cases vides ou tirets)
const REST_CODES = ["WV", "REPOS", "-", "--", ""];
function isRestCode(v: string | null | undefined): boolean {
  if (v === null || v === undefined) return false;
  return REST_CODES.includes(v.trim().toUpperCase());
}

const TeamDayView = () => {
  const { t } = useI18n();
  const [dayOffset, setDayOffset] = useState(0);
  const gridRef = useRef<HourlyGridHandle>(null);
  const [gridState, setGridState] = useState<{ canSave: boolean; saving: boolean }>({ canSave: false, saving: false });
  const handleGridStateChange = useCallback((s: { canSave: boolean; saving: boolean }) => setGridState(s), []);
  const today = new Date();
  const selectedDate = new Date(today);
  selectedDate.setDate(today.getDate() + dayOffset);
  selectedDate.setHours(0, 0, 0, 0);

  const dateStr = formatDateISO(selectedDate);
  const dayKey = getDayKeyFromDate(selectedDate);
  const dayLabel = t(`day.long.${dayKey}` as any);
  const monday = getMonday(selectedDate);
  const weekStr = formatWeekDate(monday);

  const congeLabels = (type: string) => t(`leave.${type}` as any) || type;
  const roleLabels = (role: string) => t(`role.${role}.plural` as any) || t(`role.${role}` as any) || role;

  const { currentStore } = useStore();
  const { data: weather } = useWeather(currentStore?.city, !!(currentStore as any)?.has_weather);
  const { dayHours } = useStoreSettings();
  const { employees: baseEmployees } = useStoreEmployees();
  const { employees } = useDatedEmployees(baseEmployees, dateStr);

  const { data: schedules } = useQuery({
    queryKey: ["team-day-schedules", weekStr],
    queryFn: async () => {
      const { data, error } = await supabase.from("weekly_schedules").select("*").eq("week_start", weekStr);
      if (error) throw error;
      return data;
    },
  });

  const { data: conges } = useQuery({
    queryKey: ["team-day-conges", dateStr],
    queryFn: async () => {
      const { data, error } = await supabase.from("conges").select("*").lte("date_start", dateStr).gte("date_end", dateStr);
      if (error) throw error;
      return data;
    },
  });

  const { data: dayComments } = useQuery({
    queryKey: ["team-day-comments", weekStr, currentStore?.id],
    queryFn: async () => {
      let query = supabase.from("day_comments").select("*").eq("week_start", weekStr);
      if (currentStore) query = query.eq("store_id", currentStore.id);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const dayComment = dayComments?.find((c) => c.day_key === dayKey)?.comment || null;
  const isDayFerie = dayComments?.find((c) => c.day_key === dayKey)?.is_ferie ?? false;
  const { role: authRole } = useAuth();
  const canSeeBudget = !!(currentStore as any)?.has_budget && (authRole === "admin" || authRole === "manager" || authRole === "editor");
  const dayBudget = (((dayComments?.find((c) => c.day_key === dayKey) as any)?.budget || "") as string).trim();

  // Rôle du jour (collaborateurs multi-métiers) — plages horaires possibles
  const { data: dayRoles } = useQuery({
    queryKey: ["team-day-roles", dateStr],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("employee_day_roles")
        .select("employee_id, date, role, start_time, end_time")
        .eq("date", dateStr);
      if (error) throw error;
      return (data || []) as DayRoleRow[];
    },
  });

  const multiRolesEnabled = currentStore?.has_multi_roles === true;
  const dayRoleMap = useMemo(() => (multiRolesEnabled ? groupDayRoles(dayRoles) : {}), [dayRoles, multiRolesEnabled]);

  const teamDay = employees
    ?.map((emp) => {


      const schedule = schedules?.find((s) => s.employee_id === emp.id);
      const start = schedule ? (schedule as any)[`${dayKey}_start`] : null;
      const end = schedule ? (schedule as any)[`${dayKey}_end`] : null;
      const breakStart = schedule ? (schedule as any)[`${dayKey}_break_start`] : null;
      const breakEnd = schedule ? (schedule as any)[`${dayKey}_break_end`] : null;
      const isFerie = isDayFerie || start === "FERIE" || end === "FERIE"; // legacy data + global day flag
      const isExt = start === "EXT" || end === "EXT";
      const isRoulement = start === "ROULEMENT" || end === "ROULEMENT";
      // WV, REPOS, tiret ou case vide = jour non travaillé (ni horaire, ni déplacement)
      const isRest = !isFerie && !isExt && !isRoulement && isRestCode(start) && !isTimeValue(end);
      // Un déplacement = un code magasin (ANTW, BRUGGE, …) sans heure de fin
      const isLocation = !!(
        start &&
        !isTimeValue(start) &&
        !isTimeValue(end) &&
        !isFerie && !isExt && !isRoulement && !isRest
      );
      // Une journée travaillée exige deux heures valides (évite les NaN sur données abîmées)
      const hasShift = isTimeValue(start) && isTimeValue(end) && !isFerie && !isExt && !isRoulement && !isRest && !isLocation;
      // Had planned hours before the holiday flag neutralised them
      const hadPlannedShift = !!(isTimeValue(start) && isTimeValue(end)) || (start === "FERIE" && end === "FERIE");
      const conge = conges?.find((c) => c.employee_id === emp.id);
      const notes = schedule?.notes || null;
      let netHours = 0;
      if (hasShift) {
        const dayScheduleObj = {
          [`${dayKey}_start`]: start,
          [`${dayKey}_end`]: end,
          [`${dayKey}_break_start`]: isTimeValue(breakStart) ? breakStart : null,
          [`${dayKey}_break_end`]: isTimeValue(breakEnd) ? breakEnd : null,
        };
        const computed = computeNetHours(dayScheduleObj).net;
        netHours = Number.isFinite(computed) ? computed : 0;
      }
      const roleSegments = hasShift
        ? buildRoleSegments(dayRoleMap[`${emp.id}__${dateStr}`], emp.role, start, end)
        : [];
      return { ...emp, start, end, breakStart, breakEnd, hasShift, hadPlannedShift, isFerie, isExt, isRoulement, isRest, isLocation, locationName: isLocation ? start : null, netHours, conge, notes, roleSegments };

    })
    .sort((a, b) => {
      const orderA = ROLE_ORDER.indexOf(a.role);
      const orderB = ROLE_ORDER.indexOf(b.role);
      if (orderA !== orderB) return orderA - orderB;
      const soA = (a as any).sort_order ?? 0;
      const soB = (b as any).sort_order ?? 0;
      if (soA !== soB) return soA - soB;
      return a.name.localeCompare(b.name, "fr");
    });

  const working = teamDay?.filter((e) => e.hasShift && !e.conge) || [];
  const onLeave = teamDay?.filter((e) => e.conge) || [];
  const ferie = teamDay?.filter((e) => e.isFerie && !e.conge && (isDayFerie ? e.hadPlannedShift : true)) || [];
  const ext = teamDay?.filter((e) => e.isExt && !e.conge) || [];
  const roulement = teamDay?.filter((e) => e.isRoulement && !e.conge) || [];
  const locationEmps = teamDay?.filter((e) => e.isLocation && !e.conge) || [];
  const off = teamDay?.filter((e) => !e.hasShift && !e.conge && !e.isExt && !e.isRoulement && !e.isLocation && (isDayFerie ? !e.hadPlannedShift : !e.isFerie)) || [];
  const isToday = dayOffset === 0;

  // Un collaborateur peut exercer plusieurs métiers dans la journée : il apparaît
  // dans chaque département, avec la plage horaire correspondante.
  type WorkingEntry = (typeof working)[number] & { segStart: string; segEnd: string; isSplit: boolean };
  const workingByRole: Record<string, WorkingEntry[]> = {};
  for (const emp of working) {
    const segs = emp.roleSegments.length > 0
      ? emp.roleSegments
      : [{ role: emp.role, start: emp.start as string, end: emp.end as string }];
    const isSplit = segs.length > 1;
    const hoursByRole = splitHoursByRole(emp.netHours, segs);
    for (const seg of segs) {
      (workingByRole[seg.role] ||= []).push({
        ...emp,
        role: seg.role,
        segStart: seg.start,
        segEnd: seg.end,
        isSplit,
        netHours: isSplit ? (hoursByRole[seg.role] || 0) / segs.filter((s) => s.role === seg.role).length : emp.netHours,
      });
    }
  }

  const daySetting = dayHours?.[dayKey as keyof typeof dayHours];
  const requiredSlot =
    daySetting && !daySetting.closed && !isDayFerie
      ? { start: timeToMinutes(daySetting.start), end: timeToMinutes(daySetting.end) }
      : null;
  const coverageAlerts: { role: string; uncoveredHours: number[] }[] = [];
  if (requiredSlot && requiredSlot.end > requiredSlot.start && working.length > 0) {
    for (const role of ROLE_ORDER) {
      // Les stagiaires sont un renfort et ne constituent jamais une couverture obligatoire.
      if (role === "stagiaire") continue;
      const group = workingByRole[role] || [];
      const uncovered: number[] = [];
      for (let m = requiredSlot.start; m < requiredSlot.end; m += 30) {
        const covered = group.some((emp) => (toMin(emp.segStart) ?? 0) <= m && (toMin(emp.segEnd) ?? 0) > m);
        if (!covered) uncovered.push(m);
      }
      if (uncovered.length > 0) coverageAlerts.push({ role, uncoveredHours: uncovered });

    }
  }

  // Rayon planifié mais dont tout le personnel est en pause au même moment.
  const breakGaps = requiredSlot
    ? findBreakGaps(
        Object.values(workingByRole).flat().map((emp) => ({
          role: emp.role,
          start: emp.segStart,
          end: emp.segEnd,
          breakStart: emp.breakStart,
          breakEnd: emp.breakEnd,
        })),
        requiredSlot,
      )
    : [];

  return (
    <div className="min-h-screen bg-background">
      <FnacHeader title={t("teamDay.title")} subtitle={t("teamDay.subtitle")} icon={Users}>
        <Button
          size="sm"
          className="no-print h-8 px-2 sm:px-3 text-xs gap-1.5"
          onClick={() => gridRef.current?.save()}
          disabled={!gridState.canSave}
          title={t("action.save")}
          aria-label={t("action.save")}
        >
          <Save className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{gridState.saving ? t("hourlyGrid.saving") : t("action.save")}</span>
        </Button>
        <Button variant="outline" size="sm" className="no-print h-8 px-2 sm:px-3 text-xs gap-1.5 border-foreground/20 text-foreground hover:bg-foreground/10" onClick={() => window.print()} title={t("action.print")} aria-label={t("action.print")}>
          <Printer className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t("action.print")}</span>
        </Button>
      </FnacHeader>
      <RotateHint />

      <div className="max-w-6xl mx-auto px-3 max-sm:landscape:px-2 sm:px-6 py-3 max-sm:landscape:py-2 sm:py-4">
        <div className="flex items-center justify-center flex-wrap gap-2 mb-4 max-sm:landscape:mb-2 sm:mb-6">
          <WeekNavigator mode="day" offset={dayOffset} onChange={setDayOffset} />
          <div className="text-xs text-muted-foreground">{dayLabel}{isToday && <span className="ml-2 text-accent font-medium">· {t("teamDay.today")}</span>}</div>
          {(currentStore as any)?.has_weather && <WeatherBadge data={weather} date={selectedDate} className="rounded-full border border-border px-2 py-1 text-xs" />}
          {canSeeBudget && dayBudget && (
            <div className="print:hidden inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs">
              <Wallet className="h-3.5 w-3.5 text-accent" />
              <span className="text-muted-foreground">{t("budget.dayGoal" as any)}</span>
              <span className="font-bold font-mono-data">{formatAmountBE(dayBudget) || dayBudget}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-3 max-sm:landscape:mb-2 print-summary-cards">
          <div className="rounded-lg border bg-accent/5 border-accent/20 p-2 max-sm:landscape:py-1 sm:p-3 text-center">
            <div className="text-xl max-sm:landscape:text-base sm:text-2xl font-bold text-accent leading-tight">{working.length}</div>
            <div className="text-xs text-muted-foreground">{t("teamDay.present")}</div>
          </div>
          <div className="rounded-lg border bg-primary/5 border-primary/20 p-2 max-sm:landscape:py-1 sm:p-3 text-center">
            <div className="text-xl max-sm:landscape:text-base sm:text-2xl font-bold text-primary leading-tight">{onLeave.length}</div>
            <div className="text-xs text-muted-foreground">{t("teamDay.onLeave")}</div>
          </div>
          <div className="rounded-lg border bg-muted/50 p-2 max-sm:landscape:py-1 sm:p-3 text-center">
            <div className="text-xl max-sm:landscape:text-base sm:text-2xl font-bold text-muted-foreground leading-tight">{off.length + ferie.length + roulement.length}</div>
            <div className="text-xs text-muted-foreground">{ferie.length > 0 ? t("teamDay.holidayRest") : t("teamDay.rest")}</div>
          </div>
        </div>

        {dayComment && (
          <div className="mb-4 flex items-center justify-center gap-2 rounded-lg border-2 border-amber-400 bg-amber-50 dark:bg-amber-950/30 px-3 py-2">
            <MessageSquare className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="text-xs font-semibold text-amber-800 dark:text-amber-200">{dayComment}</span>
          </div>
        )}

        {(isDayFerie || ferie.length > 0) && (
          <div className="rounded-lg bg-gray-900 dark:bg-gray-100 p-3 mb-4 flex items-center justify-center gap-2">
            <Flag className="h-4 w-4 text-white dark:text-gray-900" />
            <span className="text-sm font-bold uppercase tracking-wider text-white dark:text-gray-900">
              {t("schedule.holiday")}
            </span>
            <span className="text-xs font-medium text-white/80 dark:text-gray-900/80">
              {t("teamDay.holidayBanner")}
              {ferie.length > 0 && ` — ${ferie.length} ${t("teamDay.employeeConcerned")}`}
            </span>
          </div>
        )}

        <HourlyGrid ref={gridRef} employees={teamDay || []} date={dateStr} isFerie={isDayFerie} onStateChange={handleGridStateChange} />

        <div className="grid grid-cols-1 max-sm:landscape:grid-cols-2 sm:grid-cols-2 gap-3 sm:gap-4">
          <div className="space-y-3">
            {ROLE_ORDER.map((role) => {
              const group = workingByRole[role];
              if (!group || group.length === 0) return null;
              return (
                <div key={role}>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                    {roleLabels(role)} ({group.length})
                  </div>
                  <div className="space-y-0.5">
                    {group.map((emp, gi) => (
                      <div key={`${emp.id}-${gi}`}>
                        <div className="flex items-center justify-between py-1 px-2 rounded bg-accent/5 text-xs">
                          <span className="font-medium">
                            {getDisplayName(emp)}
                            {emp.isSplit && <span className="ml-1 text-[9px] text-muted-foreground">({roleLabels(emp.role)})</span>}
                          </span>
                          <span className="text-muted-foreground font-mono-data text-[11px]">
                            {formatTimeBE(emp.isSplit ? emp.segStart : emp.start)}–{formatTimeBE(emp.isSplit ? emp.segEnd : emp.end)} <span className="ml-1">{emp.netHours.toFixed(1)}h</span>

                          </span>
                        </div>
                        {isTimeValue(emp.breakStart) && isTimeValue(emp.breakEnd) && (
                          <div className="ml-2 mt-0.5 text-[10px] text-muted-foreground italic">
                            {t("schedule.break")} {formatTimeBE(emp.breakStart)}–{formatTimeBE(emp.breakEnd)}
                          </div>
                        )}
                        {emp.notes && (
                          <div className="ml-2 mt-0.5 mb-1 px-2 py-1 rounded bg-amber-100/80 dark:bg-amber-900/30 border-l-2 border-amber-500 text-[11px] text-amber-800 dark:text-amber-200">
                            📝 {emp.notes}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-3">
            {coverageAlerts.length > 0 && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-destructive mb-1">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {t("teamDay.uncoveredAlt")}&nbsp;

                </div>

                <div className="space-y-0.5">
                  {coverageAlerts.map(({ role, uncoveredHours }) => {
                    const ranges: string[] = [];
                    let i = 0;
                    while (i < uncoveredHours.length) {
                      const start = uncoveredHours[i];
                      let end = start;
                      while (i + 1 < uncoveredHours.length && uncoveredHours[i + 1] === end + 30) { end = uncoveredHours[++i]; }
                      ranges.push(`${formatTimeBE(minutesToTime(start))}–${formatTimeBE(minutesToTime(end + 30))}`);
                      i++;
                    }
                    return (
                      <div key={role} className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold">{roleLabels(role)}</span>
                        <span className="text-muted-foreground">{ranges.join(", ")}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {breakGaps.length > 0 && (
              <div className="rounded-lg border border-warning/40 bg-warning/10 p-2" data-testid="break-gap-alert">
                <div className="flex items-center gap-1.5 text-xs font-medium text-warning mb-1">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {t("coverage.breakGapTitle" as any)}
                </div>
                <div className="space-y-0.5">
                  {breakGaps.map(({ role, ranges }) => (
                    <div key={role} className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold">{roleLabels(role)}</span>
                      <span className="text-muted-foreground">
                        {ranges.map((r) => `${formatTimeBE(minutesToTime(r.start))}–${formatTimeBE(minutesToTime(r.end))}`).join(", ")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {onLeave.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <Palmtree className="h-3.5 w-3.5 text-primary" />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{t("teamDay.onLeave")}</span>
                </div>
                <div className="space-y-0.5">
                  {onLeave.map((emp) => (
                    <div key={emp.id} className="flex items-center justify-between py-1 px-2 rounded bg-primary/5 text-xs">
                      <span className="font-medium">{getDisplayName(emp)}</span>
                      <span className="text-primary text-[11px]">
                        {emp.conge ? congeLabels(emp.conge.type) : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {roulement.length > 0 && (
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">{t("schedule.rotation")}</div>
                <div className="flex flex-wrap gap-1">
                  {roulement.map((emp) => (
                    <span key={emp.id} className="py-0.5 px-2 rounded bg-muted/80 text-[11px] text-muted-foreground font-medium">{getDisplayName(emp)}</span>
                  ))}
                </div>
              </div>
            )}

            {locationEmps.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <MapPin className="h-3.5 w-3.5 text-indigo-500" />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{t("teamDay.travel" as any) || "Déplacements"}</span>
                </div>
                <div className="space-y-0.5">
                  {locationEmps.map((emp) => (
                    <div key={emp.id} className="flex items-center justify-between py-1 px-2 rounded bg-indigo-500/10 text-xs">
                      <span className="font-medium">{getDisplayName(emp)}</span>
                      <span className="text-indigo-600 dark:text-indigo-400 font-semibold text-[11px] flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {emp.locationName}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {ferie.length > 0 && (
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
                  <Flag className="h-3 w-3" />
                  {t("schedule.holiday")}
                </div>
                <div className="flex flex-wrap gap-1">
                  {ferie.map((emp) => (
                    <span key={emp.id} className="py-0.5 px-2 rounded bg-gray-900 dark:bg-gray-100 text-[11px] text-white dark:text-gray-900">{getDisplayName(emp)}</span>
                  ))}
                </div>
              </div>
            )}

            {off.length > 0 && (
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">{t("teamDay.rest")}</div>
                <div className="flex flex-wrap gap-1">
                  {off.map((emp) => (
                    <span key={emp.id} className="py-0.5 px-2 rounded bg-muted/50 text-[11px] text-muted-foreground">{getDisplayName(emp)}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeamDayView;
