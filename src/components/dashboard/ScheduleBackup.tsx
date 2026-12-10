import { useState } from "react";
import * as XLSX from "xlsx";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { computeNetHours } from "@/lib/hours";
import { sortByRoleOrder, formatLocalDate } from "@/lib/format";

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
      const byId = new Map(employees.map((e) => [e.id, e]));
      const rows = (await fetchAll(employees.map((e) => e.id)))
        .filter((r) => !r.week_start.startsWith("1970"));
      const order = new Map(employees.map((e, i) => [e.id, i]));
      rows.sort((a, b) => a.week_start.localeCompare(b.week_start) || (order.get(a.employee_id)! - order.get(b.employee_id)!));

      const planning = rows.map((r) => {
        const e: any = byId.get(r.employee_id);
        const o: Record<string, any> = {
          Semaine: toBE(r.week_start), Rayon: e?.role, Nom: e?.last_name || "", Prénom: e?.name, Contrat: Number(e?.contract_hours ?? 0),
        };
        for (const d of DAYS) {
          const s = r[`${d}_start`], en = r[`${d}_end`];
          o[d[0].toUpperCase() + d.slice(1)] = s && en ? `${fmt(s)} - ${fmt(en)}` : fmt(s);
          o[`Pause ${d}`] = r[`${d}_break_start`] && r[`${d}_break_end`] ? `${fmt(r[`${d}_break_start`])} - ${fmt(r[`${d}_break_end`])}` : "";
        }
        o["Heures nettes"] = Math.round(computeNetHours(r).net * 100) / 100;
        o.Notes = r.notes || "";
        return o;
      });
      const raw = rows.map((r) => {
        const e: any = byId.get(r.employee_id);
        const { id, created_at, updated_at, ...rest } = r;
        return { employee_name: e ? `${e.name} ${e.last_name || ""}`.trim() : "", employee_role: e?.role, ...rest };
      });

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(planning), "Planning");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(raw), "Backup");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(employees.map((e: any) => ({
        id: e.id, prenom: e.name, nom: e.last_name, rayon: e.role, contrat: e.contract_hours, actif: e.is_active, email: e.email,
      }))), "Collaborateurs");
      const safe = storeName.replace(/[^\w-]+/g, "_");
      XLSX.writeFile(wb, `sauvegarde-horaires-${safe}-${formatLocalDate(new Date())}.xlsx`);
      toast.success(nl ? `${rows.length} roosterlijnen geëxporteerd` : `${rows.length} lignes d'horaires exportées`);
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
