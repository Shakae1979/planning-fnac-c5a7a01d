CREATE TABLE public.employee_role_changes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
 effective_date date NOT NULL,
 role text NOT NULL CHECK (role IN ('responsable','technique','editorial','stock','caisse','stagiaire')),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (employee_id, effective_date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.employee_role_changes TO authenticated;
GRANT ALL ON public.employee_role_changes TO service_role;
ALTER TABLE public.employee_role_changes ENABLE ROW LEVEL SECURITY;
CREATE POLICY employee_role_changes_read ON public.employee_role_changes FOR SELECT TO authenticated
 USING (employee_id IN (SELECT public.my_visible_employee_ids()) OR employee_id IN (SELECT public.my_employee_ids()));
CREATE POLICY employee_role_changes_insert ON public.employee_role_changes FOR INSERT TO authenticated
 WITH CHECK (EXISTS (SELECT 1 FROM public.employees e WHERE e.id = employee_id AND public.can_manage_store(e.store_id)));
CREATE POLICY employee_role_changes_update ON public.employee_role_changes FOR UPDATE TO authenticated
 USING (EXISTS (SELECT 1 FROM public.employees e WHERE e.id = employee_id AND public.can_manage_store(e.store_id)))
 WITH CHECK (EXISTS (SELECT 1 FROM public.employees e WHERE e.id = employee_id AND public.can_manage_store(e.store_id)));
CREATE POLICY employee_role_changes_delete ON public.employee_role_changes FOR DELETE TO authenticated
 USING (EXISTS (SELECT 1 FROM public.employees e WHERE e.id = employee_id AND public.can_manage_store(e.store_id)));
CREATE INDEX employee_role_changes_date_idx ON public.employee_role_changes(effective_date, id);