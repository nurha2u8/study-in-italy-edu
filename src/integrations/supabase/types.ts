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
      blog_posts: {
        Row: {
          body_markdown: string
          category: string
          cover_image: string
          is_published: boolean
          reading_time_min: number
          slug: string
          summary: string
          title: string
          updated_at: number
        }
        Insert: {
          body_markdown?: string
          category?: string
          cover_image?: string
          is_published?: boolean
          reading_time_min?: number
          slug: string
          summary?: string
          title: string
          updated_at: number
        }
        Update: {
          body_markdown?: string
          category?: string
          cover_image?: string
          is_published?: boolean
          reading_time_min?: number
          slug?: string
          summary?: string
          title?: string
          updated_at?: number
        }
        Relationships: []
      }
      cents_sessions_cache: {
        Row: {
          id: string
          last_seen: number
          seats: number | null
          status: string
          test_date: string
          university: string
        }
        Insert: {
          id: string
          last_seen?: number
          seats?: number | null
          status: string
          test_date: string
          university: string
        }
        Update: {
          id?: string
          last_seen?: number
          seats?: number | null
          status?: string
          test_date?: string
          university?: string
        }
        Relationships: []
      }
      deadline_overrides: {
        Row: {
          call_name: string
          close_date: string
          fee: string
          hidden: boolean
          id: string
          level: string
          notes: string
          open_date: string
          portal_url: string
          status: string
          university_slug: string
          updated_at: number
        }
        Insert: {
          call_name: string
          close_date?: string
          fee?: string
          hidden?: boolean
          id: string
          level?: string
          notes?: string
          open_date?: string
          portal_url?: string
          status?: string
          university_slug: string
          updated_at: number
        }
        Update: {
          call_name?: string
          close_date?: string
          fee?: string
          hidden?: boolean
          id?: string
          level?: string
          notes?: string
          open_date?: string
          portal_url?: string
          status?: string
          university_slug?: string
          updated_at?: number
        }
        Relationships: []
      }
      deadline_sync_logs: {
        Row: {
          calls_count: number
          error_message: string | null
          id: number
          status: string
          synced_at: string
          universities_count: number
        }
        Insert: {
          calls_count: number
          error_message?: string | null
          id?: never
          status: string
          synced_at?: string
          universities_count: number
        }
        Update: {
          calls_count?: number
          error_message?: string | null
          id?: never
          status?: string
          synced_at?: string
          universities_count?: number
        }
        Relationships: []
      }
      notification_outbox: {
        Row: {
          attempt_count: number
          created_at: string
          delivered_at: string | null
          delivery_status: string
          document_id: string | null
          error_code: string | null
          event_type: string
          id: string
          idempotency_key: string
          last_attempt_at: string | null
          next_retry_at: string
          provider_message_id: string | null
          student_id: string
        }
        Insert: {
          attempt_count?: number
          created_at?: string
          delivered_at?: string | null
          delivery_status?: string
          document_id?: string | null
          error_code?: string | null
          event_type: string
          id?: string
          idempotency_key: string
          last_attempt_at?: string | null
          next_retry_at?: string
          provider_message_id?: string | null
          student_id: string
        }
        Update: {
          attempt_count?: number
          created_at?: string
          delivered_at?: string | null
          delivery_status?: string
          document_id?: string | null
          error_code?: string | null
          event_type?: string
          id?: string
          idempotency_key?: string
          last_attempt_at?: string | null
          next_retry_at?: string
          provider_message_id?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_outbox_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "student_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_outbox_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "portal_students"
            referencedColumns: ["id"]
          },
        ]
      }
      page_configs: {
        Row: {
          cta_href: string
          cta_label: string
          custom_notice: string
          eyebrow: string
          is_published: boolean
          poster_url: string
          route_path: string
          subtitle: string
          title: string
          updated_at: number
          video_enabled: boolean
          video_url: string
        }
        Insert: {
          cta_href?: string
          cta_label?: string
          custom_notice?: string
          eyebrow?: string
          is_published?: boolean
          poster_url?: string
          route_path: string
          subtitle?: string
          title?: string
          updated_at: number
          video_enabled?: boolean
          video_url?: string
        }
        Update: {
          cta_href?: string
          cta_label?: string
          custom_notice?: string
          eyebrow?: string
          is_published?: boolean
          poster_url?: string
          route_path?: string
          subtitle?: string
          title?: string
          updated_at?: number
          video_enabled?: boolean
          video_url?: string
        }
        Relationships: []
      }
      portal_cms: {
        Row: {
          key: string
          updated_at: string
          value_json: Json
        }
        Insert: {
          key: string
          updated_at?: string
          value_json?: Json
        }
        Update: {
          key?: string
          updated_at?: string
          value_json?: Json
        }
        Relationships: []
      }
      portal_rate_limits: {
        Row: {
          attempts: number
          ip: string
          last_attempt: string | null
          locked_until: string | null
        }
        Insert: {
          attempts?: number
          ip: string
          last_attempt?: string | null
          locked_until?: string | null
        }
        Update: {
          attempts?: number
          ip?: string
          last_attempt?: string | null
          locked_until?: string | null
        }
        Relationships: []
      }
      portal_staff: {
        Row: {
          active: boolean
          created_at: string
          email: string | null
          id: string
          name: string | null
          password_hash: string | null
          phone: string | null
          role: string | null
        }
        Insert: {
          active?: boolean
          created_at?: string
          email?: string | null
          id: string
          name?: string | null
          password_hash?: string | null
          phone?: string | null
          role?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string | null
          id?: string
          name?: string | null
          password_hash?: string | null
          phone?: string | null
          role?: string | null
        }
        Relationships: []
      }
      portal_students: {
        Row: {
          active: boolean
          created_at: string
          data: Json
          email: string | null
          full_name: string | null
          id: string
          password_hash: string | null
          phone: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          data?: Json
          email?: string | null
          full_name?: string | null
          id: string
          password_hash?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          data?: Json
          email?: string | null
          full_name?: string | null
          id?: string
          password_hash?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      seat_alert_attempts: {
        Row: {
          attempts: number
          phone: string
          session_id: string
          status: string
          updated_at: number
        }
        Insert: {
          attempts?: number
          phone: string
          session_id: string
          status: string
          updated_at: number
        }
        Update: {
          attempts?: number
          phone?: string
          session_id?: string
          status?: string
          updated_at?: number
        }
        Relationships: [
          {
            foreignKeyName: "seat_alert_attempts_phone_fkey"
            columns: ["phone"]
            isOneToOne: false
            referencedRelation: "seat_alert_subscribers"
            referencedColumns: ["phone"]
          },
        ]
      }
      seat_alert_subscribers: {
        Row: {
          active: boolean
          created_at: number
          email: string | null
          full_name: string | null
          notified_sessions: Json
          phone: string
          preferred_lang: string
        }
        Insert: {
          active?: boolean
          created_at?: number
          email?: string | null
          full_name?: string | null
          notified_sessions?: Json
          phone: string
          preferred_lang?: string
        }
        Update: {
          active?: boolean
          created_at?: number
          email?: string | null
          full_name?: string | null
          notified_sessions?: Json
          phone?: string
          preferred_lang?: string
        }
        Relationships: []
      }
      site_daily_stats: {
        Row: {
          date_bdt: string
          page_views: number
          unique_visitors: number
          updated_at: string
        }
        Insert: {
          date_bdt: string
          page_views?: number
          unique_visitors?: number
          updated_at?: string
        }
        Update: {
          date_bdt?: string
          page_views?: number
          unique_visitors?: number
          updated_at?: string
        }
        Relationships: []
      }
      site_daily_visitors: {
        Row: {
          created_at: string
          date_bdt: string
          first_path: string | null
          hits: number
          last_path: string | null
          visitor_hash: string
        }
        Insert: {
          created_at?: string
          date_bdt: string
          first_path?: string | null
          hits?: number
          last_path?: string | null
          visitor_hash: string
        }
        Update: {
          created_at?: string
          date_bdt?: string
          first_path?: string | null
          hits?: number
          last_path?: string | null
          visitor_hash?: string
        }
        Relationships: []
      }
      site_page_daily_stats: {
        Row: {
          date_bdt: string
          path: string
          views: number
        }
        Insert: {
          date_bdt: string
          path: string
          views?: number
        }
        Update: {
          date_bdt?: string
          path?: string
          views?: number
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: number
          value_json: Json
        }
        Insert: {
          key: string
          updated_at: number
          value_json?: Json
        }
        Update: {
          key?: string
          updated_at?: number
          value_json?: Json
        }
        Relationships: []
      }
      student_documents: {
        Row: {
          created_at: string
          deleted_at: string | null
          document_category: string
          drive_file_id: string
          file_size_bytes: number
          id: string
          mime_type: string
          original_filename: string
          review_note: string | null
          review_status: string
          reviewed_at: string | null
          reviewed_by_staff_id: string | null
          sha256_checksum: string | null
          student_id: string
          updated_at: string
          upload_status: string
          uploaded_at: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          document_category: string
          drive_file_id: string
          file_size_bytes: number
          id?: string
          mime_type: string
          original_filename: string
          review_note?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewed_by_staff_id?: string | null
          sha256_checksum?: string | null
          student_id: string
          updated_at?: string
          upload_status?: string
          uploaded_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          document_category?: string
          drive_file_id?: string
          file_size_bytes?: number
          id?: string
          mime_type?: string
          original_filename?: string
          review_note?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewed_by_staff_id?: string | null
          sha256_checksum?: string | null
          student_id?: string
          updated_at?: string
          upload_status?: string
          uploaded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_documents_reviewed_by_staff_id_fkey"
            columns: ["reviewed_by_staff_id"]
            isOneToOne: false
            referencedRelation: "portal_staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_documents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "portal_students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_drive_folders: {
        Row: {
          created_at: string
          drive_folder_id: string
          student_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          drive_folder_id: string
          student_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          drive_folder_id?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_drive_folders_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "portal_students"
            referencedColumns: ["id"]
          },
        ]
      }
      university_deadlines: {
        Row: {
          application_fee: string | null
          call_label: string
          close_date: string | null
          degree_level: string | null
          english_requirement: string | null
          id: string
          moi_accepted: boolean
          open_date: string | null
          portal_url: string | null
          raw_date_text: string
          source_url: string
          status: string
          university_name: string
          university_slug: string
          updated_at: string
        }
        Insert: {
          application_fee?: string | null
          call_label: string
          close_date?: string | null
          degree_level?: string | null
          english_requirement?: string | null
          id: string
          moi_accepted?: boolean
          open_date?: string | null
          portal_url?: string | null
          raw_date_text: string
          source_url: string
          status: string
          university_name: string
          university_slug: string
          updated_at?: string
        }
        Update: {
          application_fee?: string | null
          call_label?: string
          close_date?: string | null
          degree_level?: string | null
          english_requirement?: string | null
          id?: string
          moi_accepted?: boolean
          open_date?: string | null
          portal_url?: string | null
          raw_date_text?: string
          source_url?: string
          status?: string
          university_name?: string
          university_slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      university_overrides: {
        Row: {
          campus_image: string
          custom_description: string
          dsu_agency: string
          english: string
          featured: boolean
          fee: string
          portal_url: string
          slug: string
          updated_at: number
        }
        Insert: {
          campus_image?: string
          custom_description?: string
          dsu_agency?: string
          english?: string
          featured?: boolean
          fee?: string
          portal_url?: string
          slug: string
          updated_at: number
        }
        Update: {
          campus_image?: string
          custom_description?: string
          dsu_agency?: string
          english?: string
          featured?: boolean
          fee?: string
          portal_url?: string
          slug?: string
          updated_at?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_notification_outbox: {
        Args: {
          p_limit?: number
        }
        Returns: Database["public"]["Tables"]["notification_outbox"]["Row"][]
      }
      claim_seat_alert_attempt: {
        Args: {
          p_max_attempts: number
          p_now: number
          p_phone: string
          p_retry_delay_ms: number
          p_session_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      record_site_visit: {
        Args: {
          p_date_bdt: string
          p_path: string
          p_visitor_hash: string
        }
        Returns: undefined
      }
      register_student_document_with_outbox: {
        Args: {
          p_document_category: string
          p_drive_file_id: string
          p_file_size_bytes: number
          p_idempotency_key?: string | null
          p_mime_type: string
          p_original_filename: string
          p_sha256_checksum?: string | null
          p_student_id: string
        }
        Returns: {
          deduplicated: boolean
          document_id: string
          outbox_id: string
        }[]
      }
      replace_university_deadlines: {
        Args: {
          p_calls_count: number
          p_error_message?: string | null
          p_rows: Json
          p_status: string
          p_universities_count: number
        }
        Returns: undefined
      }
      requeue_notification_outbox: {
        Args: {
          p_outbox_id: string
        }
        Returns: boolean
      }
      settle_notification_outbox: {
        Args: {
          p_error_code?: string | null
          p_next_retry_at?: string | null
          p_outbox_id: string
          p_provider_message_id?: string | null
          p_status: string
        }
        Returns: boolean
      }
      upsert_student_drive_folder: {
        Args: {
          p_drive_folder_id: string
          p_student_id: string
        }
        Returns: {
          created: boolean
          drive_folder_id: string
        }[]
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
