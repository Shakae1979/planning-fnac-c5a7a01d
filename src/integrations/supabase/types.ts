export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      assistant_usage: {
        Row: {
          count: number
          created_at: string
          day: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          created_at?: string
          day?: string
          id?: string
          user_id: string
        }
        Update: {
          count?: number
          created_at?: string
          day?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      conges: {
        Row: {
          created_at: string
          date_end: string
          date_start: string
          employee_id: string
          id: string
          notes: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date_end: string
          date_start: string
          employee_id: string
          id?: string
          notes?: string | null
          type?: string
        }
        Update: {
          created_at?: string
          date_end?: string
          date_start?: string
          employee_id?: string
          id?: string
          notes?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "conges_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          attachment_url: string | null
          created_at: string
          email: string
          id: string
          is_read: boolean
          message: string
          name: string
          subject: string
          ticket_number: string
        }
        ComputedFields: never
        Insert: {
          attachment_url?: string | null
          created_at?: string
          email: string
          id?: string
          is_read?: boolean
          message: string
          name: string
          subject: string
          ticket_number: string
        }
        Update: {
          attachment_url?: string | null
          created_at?: string
          email?: string
          id?: string
          is_read?: boolean
          message?: string
          name?: string
          subject?: string
          ticket_number?: string
        }
        Relationships: []
      }
      day_comments: {
        Row: {
          budget: string
          comment: string
          created_at: string
          day_key: string
          id: string
          is_ferie: boolean
          store_id: string | null
          week_start: string
        }
        ComputedFields: never
        Insert: {
          budget?: string
          comment?: string
          created_at?: string
          day_key: string
          id?: string
          is_ferie?: boolean
          store_id?: string | null
          week_start: string
        }
        Update: {
          budget?: string
          comment?: string
          created_at?: string
          day_key?: string
          id?: string
          is_ferie?: boolean
          store_id?: string | null
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "day_comments_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_day_flags: {
        Row: {
          comment: string
          created_at: string
          date: string
          employee_id: string
          id: string
          sav: boolean
          socloz: boolean
        }
        ComputedFields: never
        Insert: {
          comment?: string
          created_at?: string
          date: string
          employee_id: string
          id?: string
          sav?: boolean
          socloz?: boolean
        }
        Update: {
          comment?: string
          created_at?: string
          date?: string
          employee_id?: string
          id?: string
          sav?: boolean
          socloz?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "employee_day_flags_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_day_roles: {
        Row: {
          created_at: string
          date: string
          employee_id: string
          end_time: string | null
          id: string
          role: string
          start_time: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          employee_id: string
          end_time?: string | null
          id?: string
          role: string
          start_time?: string | null
        }
        Update: {
          created_at?: string
          date?: string
          employee_id?: string
          end_time?: string | null
          id?: string
          role?: string
          start_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_day_roles_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_role_changes: {
        Row: {
          created_at: string
          effective_date: string
          employee_id: string
          id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          effective_date: string
          employee_id: string
          id?: string
          role: string
        }
        Update: {
          created_at?: string
          effective_date?: string
          employee_id?: string
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_role_changes_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          contract_hours: number
          created_at: string
          email: string | null
          id: string
          is_active: boolean
          is_cadre: boolean
          last_name: string | null
          must_change_password: boolean
          name: string
          role: string
          secondary_roles: string[]
          sort_order: number
          store_id: string | null
        }
        ComputedFields: never
        Insert: {
          contract_hours?: number
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          is_cadre?: boolean
          last_name?: string | null
          must_change_password?: boolean
          name: string
          role?: string
          secondary_roles?: string[]
          sort_order?: number
          store_id?: string | null
        }
        Update: {
          contract_hours?: number
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          is_cadre?: boolean
          last_name?: string | null
          must_change_password?: boolean
          name?: string
          role?: string
          secondary_roles?: string[]
          sort_order?: number
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      hour_change_requests: {
        Row: {
          created_at: string
          current_end: string | null
          current_start: string | null
          date: string
          decided_by: string | null
          employee_id: string
          id: string
          message: string
          new_break_end: string | null
          new_break_start: string | null
          new_end: string | null
          new_start: string | null
          status: string
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_end?: string | null
          current_start?: string | null
          date: string
          decided_by?: string | null
          employee_id: string
          id?: string
          message?: string
          new_break_end?: string | null
          new_break_start?: string | null
          new_end?: string | null
          new_start?: string | null
          status?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_end?: string | null
          current_start?: string | null
          date?: string
          decided_by?: string | null
          employee_id?: string
          id?: string
          message?: string
          new_break_end?: string | null
          new_break_start?: string | null
          new_end?: string | null
          new_start?: string | null
          status?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hour_change_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hour_change_requests_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      notified_schedule_snapshots: {
        Row: {
          employee_id: string
          id: string
          notified_at: string
          snapshot_hash: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          employee_id: string
          id?: string
          notified_at?: string
          snapshot_hash: string
          week_start: string
        }
        Update: {
          employee_id?: string
          id?: string
          notified_at?: string
          snapshot_hash?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "notified_schedule_snapshots_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_notifications: {
        Row: {
          created_at: string
          employee_id: string
          id: string
          is_read: boolean
          message: string
          store_id: string | null
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          employee_id: string
          id?: string
          is_read?: boolean
          message: string
          store_id?: string | null
          week_start: string
        }
        Update: {
          created_at?: string
          employee_id?: string
          id?: string
          is_read?: boolean
          message?: string
          store_id?: string | null
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_notifications_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_notifications_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_role_overrides: {
        Row: {
          created_at: string
          date: string
          employee_id: string
          id: string
          role: string
          slot_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          employee_id: string
          id?: string
          role: string
          slot_key: string
        }
        Update: {
          created_at?: string
          date?: string
          employee_id?: string
          id?: string
          role?: string
          slot_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_role_overrides_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      shift_swaps: {
        Row: {
          created_at: string
          decided_by: string | null
          id: string
          message: string
          requester_date: string
          requester_id: string
          status: string
          store_id: string
          target_date: string
          target_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_by?: string | null
          id?: string
          message?: string
          requester_date: string
          requester_id: string
          status?: string
          store_id: string
          target_date: string
          target_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          decided_by?: string | null
          id?: string
          message?: string
          requester_date?: string
          requester_id?: string
          status?: string
          store_id?: string
          target_date?: string
          target_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shift_swaps_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_swaps_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_swaps_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      store_settings: {
        Row: {
          created_at: string
          day_hours: Json | null
          id: string
          schedule_end_hour: number
          schedule_start_hour: number
          store_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_hours?: Json | null
          id?: string
          schedule_end_hour?: number
          schedule_start_hour?: number
          store_id: string
        }
        Update: {
          created_at?: string
          day_hours?: Json | null
          id?: string
          schedule_end_hour?: number
          schedule_start_hour?: number
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_settings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      stores: {
        Row: {
          city: string
          created_at: string
          external_code: number | null
          has_ab_weeks: boolean
          has_budget: boolean
          has_lunch_break: boolean
          has_multi_roles: boolean
          has_shift_swaps: boolean
          has_two_floors: boolean
          has_weather: boolean
          id: string
          is_direction: boolean
          moca_code: string | null
          name: string
        }
        ComputedFields: never
        Insert: {
          city: string
          created_at?: string
          external_code?: number | null
          has_ab_weeks?: boolean
          has_budget?: boolean
          has_lunch_break?: boolean
          has_multi_roles?: boolean
          has_shift_swaps?: boolean
          has_two_floors?: boolean
          has_weather?: boolean
          id?: string
          is_direction?: boolean
          moca_code?: string | null
          name: string
        }
        Update: {
          city?: string
          created_at?: string
          external_code?: number | null
          has_ab_weeks?: boolean
          has_budget?: boolean
          has_lunch_break?: boolean
          has_multi_roles?: boolean
          has_shift_swaps?: boolean
          has_two_floors?: boolean
          has_weather?: boolean
          id?: string
          is_direction?: boolean
          moca_code?: string | null
          name?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_store_assignments: {
        Row: {
          created_at: string
          id: string
          is_manager: boolean
          store_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_manager?: boolean
          store_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_manager?: boolean
          store_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_store_assignments_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      week_reviews: {
        Row: {
          advice_next_year: string
          author_name: string
          created_at: string
          id: string
          store_id: string
          summary: string
          traffic_level: string
          updated_at: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          advice_next_year?: string
          author_name?: string
          created_at?: string
          id?: string
          store_id: string
          summary?: string
          traffic_level?: string
          updated_at?: string
          week_start: string
        }
        Update: {
          advice_next_year?: string
          author_name?: string
          created_at?: string
          id?: string
          store_id?: string
          summary?: string
          traffic_level?: string
          updated_at?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "week_reviews_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_schedules: {
        Row: {
          created_at: string
          dimanche_break_end: string | null
          dimanche_break_start: string | null
          dimanche_end: string | null
          dimanche_start: string | null
          employee_id: string
          hours_base: number | null
          hours_modified: number | null
          id: string
          jeudi_break_end: string | null
          jeudi_break_start: string | null
          jeudi_end: string | null
          jeudi_start: string | null
          lundi_break_end: string | null
          lundi_break_start: string | null
          lundi_end: string | null
          lundi_start: string | null
          mardi_break_end: string | null
          mardi_break_start: string | null
          mardi_end: string | null
          mardi_start: string | null
          mercredi_break_end: string | null
          mercredi_break_start: string | null
          mercredi_end: string | null
          mercredi_start: string | null
          notes: string | null
          samedi_break_end: string | null
          samedi_break_start: string | null
          samedi_end: string | null
          samedi_start: string | null
          updated_at: string
          vendredi_break_end: string | null
          vendredi_break_start: string | null
          vendredi_end: string | null
          vendredi_start: string | null
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dimanche_break_end?: string | null
          dimanche_break_start?: string | null
          dimanche_end?: string | null
          dimanche_start?: string | null
          employee_id: string
          hours_base?: number | null
          hours_modified?: number | null
          id?: string
          jeudi_break_end?: string | null
          jeudi_break_start?: string | null
          jeudi_end?: string | null
          jeudi_start?: string | null
          lundi_break_end?: string | null
          lundi_break_start?: string | null
          lundi_end?: string | null
          lundi_start?: string | null
          mardi_break_end?: string | null
          mardi_break_start?: string | null
          mardi_end?: string | null
          mardi_start?: string | null
          mercredi_break_end?: string | null
          mercredi_break_start?: string | null
          mercredi_end?: string | null
          mercredi_start?: string | null
          notes?: string | null
          samedi_break_end?: string | null
          samedi_break_start?: string | null
          samedi_end?: string | null
          samedi_start?: string | null
          updated_at?: string
          vendredi_break_end?: string | null
          vendredi_break_start?: string | null
          vendredi_end?: string | null
          vendredi_start?: string | null
          week_start: string
        }
        Update: {
          created_at?: string
          dimanche_break_end?: string | null
          dimanche_break_start?: string | null
          dimanche_end?: string | null
          dimanche_start?: string | null
          employee_id?: string
          hours_base?: number | null
          hours_modified?: number | null
          id?: string
          jeudi_break_end?: string | null
          jeudi_break_start?: string | null
          jeudi_end?: string | null
          jeudi_start?: string | null
          lundi_break_end?: string | null
          lundi_break_start?: string | null
          lundi_end?: string | null
          lundi_start?: string | null
          mardi_break_end?: string | null
          mardi_break_start?: string | null
          mardi_end?: string | null
          mardi_start?: string | null
          mercredi_break_end?: string | null
          mercredi_break_start?: string | null
          mercredi_end?: string | null
          mercredi_start?: string | null
          notes?: string | null
          samedi_break_end?: string | null
          samedi_break_start?: string | null
          samedi_end?: string | null
          samedi_start?: string | null
          updated_at?: string
          vendredi_break_end?: string | null
          vendredi_break_start?: string | null
          vendredi_end?: string | null
          vendredi_start?: string | null
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_schedules_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calc_week_net_hours: { Args: { _schedule: Json }; Returns: number }
      can_manage_store: { Args: { _store_id: string }; Returns: boolean }
      can_view_employee: { Args: { _employee_id: string }; Returns: boolean }
      can_view_store: { Args: { _store_id: string }; Returns: boolean }
      export_hours_monthly: {
        Args: {
          _employee_id?: string
          _from: string
          _include_inactive?: boolean
          _store_id?: string
          _to: string
        }
        Returns: {
          contract_hours: number
          email: string
          employee_id: string
          last_name: string
          month: string
          month_contract: number
          month_gap: number
          month_worked: number
          name: string
          store_id: string
          store_name: string
          weeks_count: number
        }[]
      }
      export_hours_weekly: {
        Args: {
          _employee_id?: string
          _from: string
          _include_inactive?: boolean
          _store_id?: string
          _to: string
        }
        Returns: {
          contract_hours: number
          email: string
          employee_id: string
          hours_gap: number
          hours_worked: number
          last_name: string
          name: string
          store_id: string
          store_name: string
          week_start: string
        }[]
      }
      fix_day_break: {
        Args: { _dk: string; _emp: string; _ws: string }
        Returns: undefined
      }
      get_my_role: { Args: Record<PropertyKey, never>; Returns: string }
      get_my_stores: {
        Args: Record<PropertyKey, never>
        Returns: {
          store_city: string
          store_has_ab_weeks: boolean
          store_has_lunch_break: boolean
          store_has_multi_roles: boolean
          store_has_two_floors: boolean
          store_id: string
          store_is_direction: boolean
          store_name: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      my_employee_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      my_visible_employee_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      my_visible_store_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      respond_hour_request: {
        Args: { _action: string; _id: string }
        Returns: undefined
      }
      respond_shift_swap: {
        Args: { _action: string; _id: string }
        Returns: undefined
      }
      set_employee_order: { Args: { _ids: string[] }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "user" | "editor" | "manager"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user", "editor", "manager"],
    },
  },
} as const
