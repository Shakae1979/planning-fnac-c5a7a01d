-- 1. Helpers evaluated once per query (same rules as can_view_store / can_view_employee)
CREATE OR REPLACE FUNCTION public.my_visible_store_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT s.id
  FROM public.stores s
  WHERE public.has_role(auth.uid(), 'admin'::app_role)
     OR EXISTS (
       SELECT 1 FROM public.user_store_assignments usa
       JOIN public.stores d ON d.id = usa.store_id
       WHERE usa.user_id = auth.uid() AND d.is_direction
     )
     OR s.id IN (
       SELECT usa.store_id FROM public.user_store_assignments usa
       WHERE usa.user_id = auth.uid()
     )
$$;

CREATE OR REPLACE FUNCTION public.my_visible_employee_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT e.id
  FROM public.employees e
  WHERE e.store_id IN (SELECT public.my_visible_store_ids())
     OR (e.store_id IS NULL AND public.is_staff(auth.uid()))
$$;

REVOKE EXECUTE ON FUNCTION public.my_visible_store_ids() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.my_visible_employee_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_visible_store_ids() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.my_visible_employee_ids() TO authenticated, service_role;

-- 2. Policies: same conditions, evaluated once per query instead of once per row
ALTER POLICY conges_select_scoped ON public.conges USING (employee_id IN (SELECT public.my_visible_employee_ids()));
ALTER POLICY employee_day_flags_select_scoped ON public.employee_day_flags USING (employee_id IN (SELECT public.my_visible_employee_ids()));
ALTER POLICY employee_day_roles_select_scoped ON public.employee_day_roles USING (employee_id IN (SELECT public.my_visible_employee_ids()));
ALTER POLICY notified_snapshots_select_scoped ON public.notified_schedule_snapshots USING (employee_id IN (SELECT public.my_visible_employee_ids()));
ALTER POLICY schedule_notifications_select_scoped ON public.schedule_notifications USING (employee_id IN (SELECT public.my_visible_employee_ids()));
ALTER POLICY schedule_role_overrides_select_scoped ON public.schedule_role_overrides USING (employee_id IN (SELECT public.my_visible_employee_ids()));
ALTER POLICY weekly_schedules_select_scoped ON public.weekly_schedules USING (employee_id IN (SELECT public.my_visible_employee_ids()));

ALTER POLICY conges_write_staff ON public.conges USING ((SELECT public.is_staff((SELECT auth.uid())))) WITH CHECK ((SELECT public.is_staff((SELECT auth.uid()))));
ALTER POLICY day_comments_write_staff ON public.day_comments USING ((SELECT public.is_staff((SELECT auth.uid())))) WITH CHECK ((SELECT public.is_staff((SELECT auth.uid()))));
ALTER POLICY employee_day_flags_write_staff ON public.employee_day_flags USING ((SELECT public.is_staff((SELECT auth.uid())))) WITH CHECK ((SELECT public.is_staff((SELECT auth.uid()))));
ALTER POLICY employee_day_roles_write_staff ON public.employee_day_roles USING ((SELECT public.is_staff((SELECT auth.uid())))) WITH CHECK ((SELECT public.is_staff((SELECT auth.uid()))));
ALTER POLICY employees_write_staff ON public.employees USING ((SELECT public.is_staff((SELECT auth.uid())))) WITH CHECK ((SELECT public.is_staff((SELECT auth.uid()))));
ALTER POLICY notified_snapshots_write_staff ON public.notified_schedule_snapshots USING ((SELECT public.is_staff((SELECT auth.uid())))) WITH CHECK ((SELECT public.is_staff((SELECT auth.uid()))));
ALTER POLICY schedule_notifications_write_staff ON public.schedule_notifications USING ((SELECT public.is_staff((SELECT auth.uid())))) WITH CHECK ((SELECT public.is_staff((SELECT auth.uid()))));
ALTER POLICY schedule_role_overrides_write_staff ON public.schedule_role_overrides USING ((SELECT public.is_staff((SELECT auth.uid())))) WITH CHECK ((SELECT public.is_staff((SELECT auth.uid()))));
ALTER POLICY weekly_schedules_write_staff ON public.weekly_schedules USING ((SELECT public.is_staff((SELECT auth.uid())))) WITH CHECK ((SELECT public.is_staff((SELECT auth.uid()))));

ALTER POLICY day_comments_select_scoped ON public.day_comments USING (
  store_id IN (SELECT public.my_visible_store_ids())
  OR (store_id IS NULL AND (SELECT public.is_staff((SELECT auth.uid()))))
);

ALTER POLICY employees_select_scoped ON public.employees USING (
  store_id IN (SELECT public.my_visible_store_ids())
  OR (store_id IS NULL AND (SELECT public.is_staff((SELECT auth.uid()))))
);
ALTER POLICY employees_select_own_by_email ON public.employees USING (
  email IS NOT NULL AND lower(email) = (SELECT lower(auth.jwt() ->> 'email'))
);

ALTER POLICY schedule_notifications_select_own ON public.schedule_notifications USING (employee_id IN (SELECT public.my_employee_ids()));
ALTER POLICY schedule_notifications_mark_read_own ON public.schedule_notifications
  USING (employee_id IN (SELECT public.my_employee_ids()))
  WITH CHECK (employee_id IN (SELECT public.my_employee_ids()));

ALTER POLICY "Stores readable by allowed users" ON public.stores USING (
  id IN (SELECT public.my_visible_store_ids())
  OR id IN (SELECT e.store_id FROM public.employees e WHERE e.id IN (SELECT public.my_employee_ids()))
);
ALTER POLICY "Admins can manage stores" ON public.stores
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));
ALTER POLICY "Managers can update assigned stores" ON public.stores
  USING ((SELECT public.has_role((SELECT auth.uid()), 'manager'::app_role))
         AND id IN (SELECT usa.store_id FROM public.user_store_assignments usa WHERE usa.user_id = (SELECT auth.uid())))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'manager'::app_role))
         AND id IN (SELECT usa.store_id FROM public.user_store_assignments usa WHERE usa.user_id = (SELECT auth.uid())));

ALTER POLICY "Store settings readable by allowed users" ON public.store_settings USING (
  store_id IN (SELECT public.my_visible_store_ids())
  OR store_id IN (SELECT e.store_id FROM public.employees e WHERE e.id IN (SELECT public.my_employee_ids()))
);
ALTER POLICY "Admins can manage store settings" ON public.store_settings
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));
ALTER POLICY "Managers can manage own store settings" ON public.store_settings
  USING ((SELECT public.has_role((SELECT auth.uid()), 'manager'::app_role))
         AND store_id IN (SELECT usa.store_id FROM public.user_store_assignments usa WHERE usa.user_id = (SELECT auth.uid())))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'manager'::app_role))
         AND store_id IN (SELECT usa.store_id FROM public.user_store_assignments usa WHERE usa.user_id = (SELECT auth.uid())));

ALTER POLICY "Admins can manage all roles" ON public.user_roles
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));
ALTER POLICY "Users can read own roles" ON public.user_roles USING (user_id = (SELECT auth.uid()));
ALTER POLICY "Admins can manage store assignments" ON public.user_store_assignments
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));
ALTER POLICY "Users can read own store assignments" ON public.user_store_assignments USING (user_id = (SELECT auth.uid()));

-- 3. Indexes for the most frequent reads and for foreign keys
CREATE INDEX IF NOT EXISTS weekly_schedules_week_start_idx ON public.weekly_schedules (week_start);
CREATE INDEX IF NOT EXISTS conges_employee_dates_idx ON public.conges (employee_id, date_start, date_end);
CREATE INDEX IF NOT EXISTS conges_dates_idx ON public.conges (date_start, date_end);
CREATE INDEX IF NOT EXISTS schedule_notifications_employee_created_idx ON public.schedule_notifications (employee_id, created_at DESC);
CREATE INDEX IF NOT EXISTS schedule_notifications_store_id_idx ON public.schedule_notifications (store_id);
CREATE INDEX IF NOT EXISTS employees_lower_email_idx ON public.employees (lower(email));
CREATE INDEX IF NOT EXISTS employee_day_roles_date_idx ON public.employee_day_roles (date);
CREATE INDEX IF NOT EXISTS employee_day_flags_employee_id_idx ON public.employee_day_flags (employee_id);
CREATE INDEX IF NOT EXISTS schedule_role_overrides_employee_id_idx ON public.schedule_role_overrides (employee_id);
CREATE INDEX IF NOT EXISTS day_comments_store_id_idx ON public.day_comments (store_id);
CREATE INDEX IF NOT EXISTS hour_change_requests_employee_id_idx ON public.hour_change_requests (employee_id);
CREATE INDEX IF NOT EXISTS hour_change_requests_store_id_idx ON public.hour_change_requests (store_id);
CREATE INDEX IF NOT EXISTS shift_swaps_requester_id_idx ON public.shift_swaps (requester_id);
CREATE INDEX IF NOT EXISTS shift_swaps_target_id_idx ON public.shift_swaps (target_id);
CREATE INDEX IF NOT EXISTS shift_swaps_store_id_idx ON public.shift_swaps (store_id);
CREATE INDEX IF NOT EXISTS user_store_assignments_store_id_idx ON public.user_store_assignments (store_id);

-- 4. Proof of equivalence: for every existing account (plus one unknown account),
--    the new helpers must return exactly what the old per-row checks allowed.
DO $$
DECLARE
  u uuid;
  bad_emp int;
  bad_store int;
  checked int := 0;
BEGIN
  FOR u IN
    SELECT user_id FROM public.user_roles
    UNION SELECT user_id FROM public.user_store_assignments
    UNION SELECT gen_random_uuid()
  LOOP
    PERFORM set_config('request.jwt.claim.sub', u::text, true);
    PERFORM set_config('request.jwt.claims', json_build_object('sub', u::text, 'role', 'authenticated')::text, true);
    IF auth.uid() IS DISTINCT FROM u THEN
      RAISE EXCEPTION 'equivalence check could not impersonate account %', u;
    END IF;

    SELECT count(*) INTO bad_emp FROM public.employees e
    WHERE public.can_view_employee(e.id) IS DISTINCT FROM (e.id IN (SELECT public.my_visible_employee_ids()));

    SELECT count(*) INTO bad_store FROM public.stores s
    WHERE public.can_view_store(s.id) IS DISTINCT FROM (s.id IN (SELECT public.my_visible_store_ids()));

    IF bad_emp > 0 OR bad_store > 0 THEN
      RAISE EXCEPTION 'access rules differ for account %: % employees, % stores', u, bad_emp, bad_store;
    END IF;
    checked := checked + 1;
  END LOOP;
  IF checked < 2 THEN
    RAISE EXCEPTION 'equivalence check ran on too few accounts (%)', checked;
  END IF;
END $$;