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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      application_calls: {
        Row: {
          call_name: string
          checked_on: string | null
          close_date: string | null
          created_at: string
          fee: string | null
          id: string
          level: string
          notes: string | null
          open_date: string | null
          portal_url: string | null
          source_url: string | null
          university_slug: string
          verified: boolean
        }
        Insert: {
          call_name?: string
          checked_on?: string | null
          close_date?: string | null
          created_at?: string
          fee?: string | null
          id?: string
          level?: string
          notes?: string | null
          open_date?: string | null
          portal_url?: string | null
          source_url?: string | null
          university_slug: string
          verified?: boolean
        }
        Update: {
          call_name?: string
          checked_on?: string | null
          close_date?: string | null
          created_at?: string
          fee?: string | null
          id?: string
          level?: string
          notes?: string | null
          open_date?: string | null
          portal_url?: string | null
          source_url?: string | null
          university_slug?: string
          verified?: boolean
        }
        Relationships: []
      }
      consultation_requests: {
        Row: {
          cgpa: string | null
          city: string | null
          created_at: string
          email: string | null
          english_test: string | null
          id: string
          intake: string | null
          last_degree: string | null
          level: string | null
          message: string | null
          name: string
          phone: string
          status: string
        }
        Insert: {
          cgpa?: string | null
          city?: string | null
          created_at?: string
          email?: string | null
          english_test?: string | null
          id?: string
          intake?: string | null
          last_degree?: string | null
          level?: string | null
          message?: string | null
          name: string
          phone: string
          status?: string
        }
        Update: {
          cgpa?: string | null
          city?: string | null
          created_at?: string
          email?: string | null
          english_test?: string | null
          id?: string
          intake?: string | null
          last_degree?: string | null
          level?: string | null
          message?: string | null
          name?: string
          phone?: string
          status?: string
        }
        Relationships: []
      }
      program_reports: {
        Row: {
          admin_note: string | null
          contact: string | null
          created_at: string
          details: string
          id: string
          issue_type: string
          level: string
          programme: string | null
          resolved_at: string | null
          status: string
          university_slug: string
        }
        Insert: {
          admin_note?: string | null
          contact?: string | null
          created_at?: string
          details: string
          id?: string
          issue_type?: string
          level?: string
          programme?: string | null
          resolved_at?: string | null
          status?: string
          university_slug: string
        }
        Update: {
          admin_note?: string | null
          contact?: string | null
          created_at?: string
          details?: string
          id?: string
          issue_type?: string
          level?: string
          programme?: string | null
          resolved_at?: string | null
          status?: string
          university_slug?: string
        }
        Relationships: []
      }
      program_verifications: {
        Row: {
          checked_on: string | null
          id: string
          level: string
          notes: string | null
          source_url: string | null
          university_slug: string
          updated_at: string
          verified: boolean
        }
        Insert: {
          checked_on?: string | null
          id?: string
          level: string
          notes?: string | null
          source_url?: string | null
          university_slug: string
          updated_at?: string
          verified?: boolean
        }
        Update: {
          checked_on?: string | null
          id?: string
          level?: string
          notes?: string | null
          source_url?: string | null
          university_slug?: string
          updated_at?: string
          verified?: boolean
        }
        Relationships: []
      }
      regional_scholarships: {
        Row: {
          agency: string
          close_date: string | null
          created_at: string
          id: string
          notes: string | null
          open_date: string | null
          portal_url: string | null
          region: string
          university_slugs: string[]
        }
        Insert: {
          agency: string
          close_date?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          open_date?: string | null
          portal_url?: string | null
          region: string
          university_slugs?: string[]
        }
        Update: {
          agency?: string
          close_date?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          open_date?: string | null
          portal_url?: string | null
          region?: string
          university_slugs?: string[]
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string
          country: string | null
          created_at: string
          id: string
          name: string
          rating: number
        }
        Insert: {
          comment: string
          country?: string | null
          created_at?: string
          id?: string
          name: string
          rating: number
        }
        Update: {
          comment?: string
          country?: string | null
          created_at?: string
          id?: string
          name?: string
          rating?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
