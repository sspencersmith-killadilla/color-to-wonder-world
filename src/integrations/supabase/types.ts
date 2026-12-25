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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      cities: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          pin_hash: string | null
          pin_salt: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id: string
          name: string
          pin_hash?: string | null
          pin_salt?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          pin_hash?: string | null
          pin_salt?: string | null
        }
        Relationships: []
      }
      city_signups: {
        Row: {
          city_id: string
          created_at: string
          id: string
          ip_hash: string
        }
        ComputedFields: never
        Insert: {
          city_id: string
          created_at?: string
          id?: string
          ip_hash: string
        }
        Update: {
          city_id?: string
          created_at?: string
          id?: string
          ip_hash?: string
        }
        Relationships: []
      }
      custom_characters: {
        Row: {
          active: boolean
          art_data: string
          city_id: string
          created_at: string
          id: string
          label: string
          motion: string
          size: number
          zone: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          art_data: string
          city_id?: string
          created_at?: string
          id: string
          label: string
          motion: string
          size?: number
          zone: string
        }
        Update: {
          active?: boolean
          art_data?: string
          city_id?: string
          created_at?: string
          id?: string
          label?: string
          motion?: string
          size?: number
          zone?: string
        }
        Relationships: []
      }
      custom_worlds: {
        Row: {
          active: boolean
          areas: Json | null
          base_theme: string
          city_id: string
          created_at: string
          id: string
          image_data: string
          label: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          areas?: Json | null
          base_theme?: string
          city_id?: string
          created_at?: string
          id: string
          image_data: string
          label: string
        }
        Update: {
          active?: boolean
          areas?: Json | null
          base_theme?: string
          city_id?: string
          created_at?: string
          id?: string
          image_data?: string
          label?: string
        }
        Relationships: []
      }
      scan_stats: {
        Row: {
          auto_approved: number
          character_id: string
          city_id: string
          day: string
          held_approval: number
          held_low_match: number
          held_not_sheet: number
          held_wrong_sheet: number
          hour: number
          keepsake_opens: number
          named: number
          qr_launch: number
          rejected: number
          removed: number
          score_count: number
          score_sum: number
          screen_id: string
          staff_approved: number
          submitted: number
          theme: string
          wait_count: number
          wait_seconds: number
        }
        ComputedFields: never
        Insert: {
          auto_approved?: number
          character_id: string
          city_id: string
          day: string
          held_approval?: number
          held_low_match?: number
          held_not_sheet?: number
          held_wrong_sheet?: number
          hour: number
          keepsake_opens?: number
          named?: number
          qr_launch?: number
          rejected?: number
          removed?: number
          score_count?: number
          score_sum?: number
          screen_id: string
          staff_approved?: number
          submitted?: number
          theme: string
          wait_count?: number
          wait_seconds?: number
        }
        Update: {
          auto_approved?: number
          character_id?: string
          city_id?: string
          day?: string
          held_approval?: number
          held_low_match?: number
          held_not_sheet?: number
          held_wrong_sheet?: number
          hour?: number
          keepsake_opens?: number
          named?: number
          qr_launch?: number
          rejected?: number
          removed?: number
          score_count?: number
          score_sum?: number
          screen_id?: string
          staff_approved?: number
          submitted?: number
          theme?: string
          wait_count?: number
          wait_seconds?: number
        }
        Relationships: []
      }
      scans: {
        Row: {
          approved_at: string | null
          character_id: string
          city_id: string
          created_at: string
          first_name: string | null
          id: string
          image_path: string
          name_hidden: boolean
          outline_score: number | null
          review_reason: string | null
          screen_id: string
          status: string
          world_theme: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          character_id: string
          city_id?: string
          created_at?: string
          first_name?: string | null
          id?: string
          image_path: string
          name_hidden?: boolean
          outline_score?: number | null
          review_reason?: string | null
          screen_id?: string
          status?: string
          world_theme?: string | null
        }
        Update: {
          approved_at?: string | null
          character_id?: string
          city_id?: string
          created_at?: string
          first_name?: string | null
          id?: string
          image_path?: string
          name_hidden?: boolean
          outline_score?: number | null
          review_reason?: string | null
          screen_id?: string
          status?: string
          world_theme?: string | null
        }
        Relationships: []
      }
      screens: {
        Row: {
          active: boolean
          archived: boolean
          city_id: string
          created_at: string
          id: string
          label: string
          show_samples: boolean
          theme: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          archived?: boolean
          city_id?: string
          created_at?: string
          id: string
          label: string
          show_samples?: boolean
          theme?: string
        }
        Update: {
          active?: boolean
          archived?: boolean
          city_id?: string
          created_at?: string
          id?: string
          label?: string
          show_samples?: boolean
          theme?: string
        }
        Relationships: []
      }
      world_settings: {
        Row: {
          approval_mode: boolean
          archived_characters: NonNullable<Json>
          archived_worlds: NonNullable<Json>
          character_minutes: number
          character_worlds: NonNullable<Json>
          city_id: string
          cleanup_time: string
          id: number
          last_cleanup_date: string | null
          reload_time: string
          scans_today: number
          scans_today_date: string | null
          show_samples: boolean
          sound_on: boolean
          theme: string
          timezone: string
          zone_limit: number
        }
        ComputedFields: never
        Insert: {
          approval_mode?: boolean
          archived_characters?: NonNullable<Json>
          archived_worlds?: NonNullable<Json>
          character_minutes?: number
          character_worlds?: NonNullable<Json>
          city_id?: string
          cleanup_time?: string
          id?: number
          last_cleanup_date?: string | null
          reload_time?: string
          scans_today?: number
          scans_today_date?: string | null
          show_samples?: boolean
          sound_on?: boolean
          theme?: string
          timezone?: string
          zone_limit?: number
        }
        Update: {
          approval_mode?: boolean
          archived_characters?: NonNullable<Json>
          archived_worlds?: NonNullable<Json>
          character_minutes?: number
          character_worlds?: NonNullable<Json>
          city_id?: string
          cleanup_time?: string
          id?: number
          last_cleanup_date?: string | null
          reload_time?: string
          scans_today?: number
          scans_today_date?: string | null
          show_samples?: boolean
          sound_on?: boolean
          theme?: string
          timezone?: string
          zone_limit?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      bump_scan_stats: {
        Args: {
          p_character: string
          p_city: string
          p_day: string
          p_delta: Json
          p_hour: number
          p_screen: string
          p_theme: string
        }
        Returns: undefined
      }
      scan_stats_city_totals: {
        Args: { p_cities: string[]; p_from: string }
        Returns: {
          city_id: string
          submitted: number
        }[]
      }
      scan_stats_report: {
        Args: { p_city: string; p_from: string; p_to: string }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
