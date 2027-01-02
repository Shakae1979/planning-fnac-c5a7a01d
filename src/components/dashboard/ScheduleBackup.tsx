import { fetchRoleHistory } from "@/hooks/useEmployeeRoles";
import { withDatedRole, employeeRoleAt } from "@/lib/employee-roles";
import { useState } from "react";
import { getRoleColors } from "@/lib/role-colors";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { computeNetHours } from "@/lib/hours";
import { sortByRoleOrder, formatLocalDate, getWeekNumber, getISOYear } from "@/lib/format";

const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const fmt = (t?: string | null) => (t ? (/^\d{1,2}:\d{2}/.test(t) ? t.slice(0, 5).replace(":", "h") : t) : "");
const toBE = (iso: string) => iso.split("-").reverse().join("/");

async function fetchAll(ids: string[]) {
  const rows: any[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100);
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from("weekly_schedules").select("*")
        .in("employee_id", chunk).order("week_start").range(from, from + 999);
      if (error) throw error;
      rows.push(...(data || []));
      if (!data || data.length < 1000) break;
    }
  }
  return rows;
}

export function ScheduleBackup({ storeId, storeName, compact }: { storeId: string; storeName: string; compact?: boolean }) {
  const { lang } = useI18n() as any;
  const nl = lang === "nl";
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const { data: emps, error } = await supabase.from("employees").select("*").eq("store_id", storeId);
      if (error) throw error;
      const employees = sortByRoleOrder((emps || []) as any[], ["responsable", "technique", "editorial", "stock", "caisse", "stagiaire"]);
      const roleChanges = await fetchRoleHistory(employees.map((e) => e.id));
      const byId = new Map(employees.map((e) => [e.id, e]));
      const rows = (await fetchAll(employees.map((e) => e.id)))
        .filter((r) => !r.week_start.startsWith("1970"));
      const order = new Map(employees.map((e, i) => [e.id, i]));
      rows.sort((a, b) => a.week_start.localeCompare(b.week_start) || (order.get(a.employee_id)! - order.get(b.employee_id)!));

      const HUE: Record<string, [string, string]> = {
        red: ["FEE2E2", "EF4444"], orange: ["FFEDD5", "F97316"], yellow: ["FEF9C3", "EAB308"], green: ["DCFCE7", "22C55E"],
        blue: ["DBEAFE", "3B82F6"], purple: ["F3E8FF", "A855F7"], fuchsia: ["FAE8FF", "D946EF"], cyan: ["CFFAFE", "06B6D4"],
        slate: ["F1F5F9", "64748B"], gray: ["F3F4F6", "6B7280"], emerald: ["D1FAE5", "10B981"], teal: ["CCFBF1", "14B8A6"],
        pink: ["FCE7F3", "EC4899"], indigo: ["E0E7FF", "6366F1"], sky: ["E0F2FE", "0EA5E9"], amber: ["FEF3C7", "F59E0B"], lime: ["ECFCCB", "84CC16"], violet: ["EDE9FE", "8B5CF6"], rose: ["FFE4E6", "F43F5E"],
      };
      const ROLE_LABEL: Record<string, string> = { responsable: "Responsables", technique: "Technique", editorial: "Éditorial", stock: "Stock", caisse: "Caisse", stagiaire: "Stagiaires" };
      const colorsOf = (role: string) => HUE[getRoleColors(role)?.hue] || HUE.gray;
      const fill = (argb: string) => ({ type: "pattern" as const, pattern: "solid" as const, fgColor: { argb: "FF" + argb } });
      const thin = { style: "thin" as const, color: { argb: "FFD1D5DB" } };
      const border = { top: thin, left: thin, bottom: thin, right: thin };

      const ExcelJS = (await import("exceljs")).default;
      const wb = new ExcelJS.Workbook();
      wb.creator = "Planning Fnac";
      const weeks = [...new Set(rows.map((r) => r.week_start))].sort().reverse();
      const used = new Set<string>();
      for (const ws of weeks) {
        const monday = new Date(ws + "T00:00:00");
        let name = `S${String(getWeekNumber(monday)).padStart(2, "0")} ${getISOYear(monday)}`;
        while (used.has(name)) name += "'";
        used.add(name);
        const sh = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 3, xSplit: 2 }], pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
        sh.columns = [{ width: 24 }, { width: 9 }, ...DAYS.map(() => ({ width: 17 })), { width: 10 }, { width: 28 }];
        const end = new Date(monday); end.setDate(end.getDate() + 6);
        sh.mergeCells(1, 1, 1, 11);
        const t = sh.getCell(1, 1);
        t.value = `${storeName} — Semaine ${getWeekNumber(monday)} (${toBE(ws)} → ${toBE(formatLocalDate(end))})`;
        t.font = { bold: true, size: 14, color: { argb: "FFFFFFFF" } };
        t.fill = fill("2F3640"); t.alignment = { vertical: "middle" }; sh.getRow(1).height = 26;
        const hdr = sh.getRow(3);
        ["Collaborateur", "Contrat", ...DAYS.map((d, i) => {
          const dt = new Date(monday); dt.setDate(dt.getDate() + i);
          return `${d[0].toUpperCase() + d.slice(1)} ${toBE(formatLocalDate(dt)).slice(0, 5)}`;
        }), "Heures", "Notes"].forEach((v, i) => {
          const c = hdr.getCell(i + 1);
          c.value = v; c.font = { bold: true, color: { argb: "FF1F2937" } }; c.fill = fill("E1A400");
          c.alignment = { horizontal: "center", vertical: "middle" }; c.border = border;
        });
        hdr.height = 20;
        let lastRole = "";
        const weekEmployees = sortByRoleOrder(employees.map((e) => withDatedRole(e, roleChanges, ws)), ["responsable", "technique", "editorial", "stock", "caisse", "stagiaire"]);
        const weekOrder = new Map(weekEmployees.map((e, i) => [e.id, i]));
        const weekById = new Map(weekEmployees.map((e) => [e.id, e]));
        for (const r of rows.filter((x) => x.week_start === ws).sort((a, b) => weekOrder.get(a.employee_id)! - weekOrder.get(b.employee_id)!)) {
          const e: any = weekById.get(r.employee_id);
          const [soft, strong] = colorsOf(e?.role || "");
          if (e?.role !== lastRole) {
            lastRole = e?.role;
            const gr = sh.addRow([ROLE_LABEL[e?.role] || e?.role || ""]);
            sh.mergeCells(gr.number, 1, gr.number, 11);
            gr.getCell(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
            gr.getCell(1).fill = fill(strong);
          }
          const vals = DAYS.map((d) => {
            const st = r[`${d}_start`], en = r[`${d}_end`];
            if (!st) return "";
            let v = en ? `${fmt(st)} - ${fmt(en)}` : fmt(st);
            if (r[`${d}_break_start`] && r[`${d}_break_end`]) v += `\nPause ${fmt(r[`${d}_break_start`])}-${fmt(r[`${d}_break_end`])}`;
            return v;
          });
          // Une ligne aux horaires abîmés (code texte à la place d'une heure) ne doit jamais produire
          // un nombre invalide : Excel refuserait d'ouvrir le fichier.
          const net = computeNetHours(r).net;
          const row = sh.addRow([e ? `${e.name} ${e.last_name || ""}`.trim() : "", Number(e?.contract_hours ?? 0) || 0, ...vals,
            Number.isFinite(net) ? Math.round(net * 100) / 100 : 0, r.notes || ""]);
          row.eachCell({ includeEmpty: true }, (c, col) => {
            c.border = border;
            c.alignment = { vertical: "middle", wrapText: true, horizontal: col >= 2 && col <= 10 ? "center" : "left" };
            if (col === 1) { c.fill = fill(soft); c.font = { bold: true }; }
            else if (col >= 3 && col <= 9) {
              const v = String(c.value || "");
              if (!v) c.fill = fill("F9FAFB");
              else if (!/\d/.test(v.slice(0, 1))) { c.fill = fill("E5E7EB"); c.font = { italic: true, color: { argb: "FF6B7280" } }; }
            } else if (col === 10) {
              c.font = { bold: true }; c.numFmt = "0.00";
              const ch = Number(e?.contract_hours ?? 0);
              if (ch > 0 && Math.abs(Number(c.value) - ch) > 0.01) c.font = { bold: true, color: { argb: Number(c.value) > ch ? "FFDC2626" : "FFD97706" } };
            }
          });
          row.height = vals.some((v) => v.includes("\n")) ? 30 : 18;
        }
      }

      const raw = rows.map((r) => {
        const e: any = byId.get(r.employee_id);
        const { created_at, updated_at, ...rest } = r;
        return { employee_name: e ? `${e.name} ${e.last_name || ""}`.trim() : "", employee_role: e ? employeeRoleAt(withDatedRole(e, roleChanges, r.week_start), r.week_start) : "", ...rest };
      });
      const addPlain = (title: string, data: any[]) => {
        const sh = wb.addWorksheet(title, { views: [{ state: "frozen", ySplit: 1 }] });
        if (!data.length) return;
        const keys = Object.keys(data[0]);
        sh.columns = keys.map((k) => ({ header: k, key: k, width: Math.max(12, k.length + 2) }));
        data.forEach((d) => sh.addRow(d));
        sh.getRow(1).eachCell((c) => { c.font = { bold: true }; c.fill = fill("E5E7EB"); });
      };
      addPlain("Collaborateurs", employees.map((e: any) => ({ id: e.id, prenom: e.name, nom: e.last_name, rayon: e.role, contrat: e.contract_hours, actif: e.is_active, email: e.email })));
      addPlain("Changements métiers", roleChanges);
      addPlain("Backup", raw);

      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sauvegarde-horaires-${storeName.replace(/[^\w-]+/g, "_")}-${formatLocalDate(new Date())}.xlsx`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast.success(nl ? `${rows.length} roosterlijnen geëxporteerd` : `${rows.length} lignes d'horaires exportées (un onglet par semaine)`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (compact) {
    return (
      <Button variant="outline" size="sm" onClick={run} disabled={busy} className="print:hidden">
        <Download className="h-3.5 w-3.5 mr-1" /> {busy ? "…" : nl ? "Back-up Excel" : "Sauvegarde Excel"}
      </Button>
    );
  }

  return (
    <div className="kpi-card flex items-start gap-3">
      <div className="flex-1">
        <p className="text-sm font-medium text-foreground">{nl ? "Back-up van de roosters (Excel)" : "Sauvegarde des horaires (Excel)"}</p>
        <p className="text-xs text-muted-foreground">
          {nl ? "Download alle roosters van de winkel in één Excel-bestand, voor het geval de site uitvalt."
              : "Télécharge tous les horaires du magasin dans un fichier Excel, en cas de panne du site."}
        </p>
      </div>
      <Button size="sm" onClick={run} disabled={busy}>
        <Download className="h-4 w-4 mr-1" />
        {busy ? "…" : nl ? "Downloaden" : "Télécharger"}
      </Button>
    </div>
  );
}
