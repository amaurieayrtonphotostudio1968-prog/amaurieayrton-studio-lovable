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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      gallery_categories: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      guide_unlock_attempts: {
        Row: {
          completed_at: string | null
          created_at: string
          download_started_at: string | null
          expires_at: string
          guide_id: string
          id: string
          visitor_token: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          download_started_at?: string | null
          expires_at?: string
          guide_id: string
          id?: string
          visitor_token: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          download_started_at?: string | null
          expires_at?: string
          guide_id?: string
          id?: string
          visitor_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "guide_unlock_attempts_guide_id_fkey"
            columns: ["guide_id"]
            isOneToOne: false
            referencedRelation: "guides"
            referencedColumns: ["id"]
          },
        ]
      }
      guide_unlock_events: {
        Row: {
          attempt_id: string
          created_at: string
          id: string
          step: string
        }
        Insert: {
          attempt_id: string
          created_at?: string
          id?: string
          step: string
        }
        Update: {
          attempt_id?: string
          created_at?: string
          id?: string
          step?: string
        }
        Relationships: [
          {
            foreignKeyName: "guide_unlock_events_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "guide_unlock_attempts"
            referencedColumns: ["id"]
          },
        ]
      }
      guides: {
        Row: {
          active: boolean
          category: string
          cover_path: string | null
          created_at: string
          created_by: string | null
          download_count: number
          featured: boolean
          full_description: string
          id: string
          instagram_click_count: number
          instagram_url: string
          modal_open_count: number
          page_count: number | null
          pdf_path: string | null
          post_click_count: number
          post_url: string
          require_confirm: boolean
          require_instagram: boolean
          require_post: boolean
          require_share: boolean
          share_count: number
          share_message: string
          share_url: string
          short_description: string
          show_public_counter: boolean
          slug: string
          sort_order: number
          title: string
          unlock_count: number
          unlock_mode: string
          updated_at: string
          view_count: number
        }
        Insert: {
          active?: boolean
          category: string
          cover_path?: string | null
          created_at?: string
          created_by?: string | null
          download_count?: number
          featured?: boolean
          full_description?: string
          id?: string
          instagram_click_count?: number
          instagram_url?: string
          modal_open_count?: number
          page_count?: number | null
          pdf_path?: string | null
          post_click_count?: number
          post_url?: string
          require_confirm?: boolean
          require_instagram?: boolean
          require_post?: boolean
          require_share?: boolean
          share_count?: number
          share_message?: string
          share_url?: string
          short_description?: string
          show_public_counter?: boolean
          slug: string
          sort_order?: number
          title: string
          unlock_count?: number
          unlock_mode?: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          active?: boolean
          category?: string
          cover_path?: string | null
          created_at?: string
          created_by?: string | null
          download_count?: number
          featured?: boolean
          full_description?: string
          id?: string
          instagram_click_count?: number
          instagram_url?: string
          modal_open_count?: number
          page_count?: number | null
          pdf_path?: string | null
          post_click_count?: number
          post_url?: string
          require_confirm?: boolean
          require_instagram?: boolean
          require_post?: boolean
          require_share?: boolean
          share_count?: number
          share_message?: string
          share_url?: string
          short_description?: string
          show_public_counter?: boolean
          slug?: string
          sort_order?: number
          title?: string
          unlock_count?: number
          unlock_mode?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: []
      }
      invitation_phrases: {
        Row: {
          active: boolean
          category: string
          created_at: string
          created_by: string | null
          id: string
          text: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          category: string
          created_at?: string
          created_by?: string | null
          id?: string
          text: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          text?: string
          updated_at?: string
        }
        Relationships: []
      }
      media_items: {
        Row: {
          alt_text: string
          category: string
          created_at: string
          created_by: string | null
          focal_x: number
          focal_y: number
          id: string
          is_active: boolean
          is_featured: boolean
          position: number
          row_break: boolean
          show_in_home: boolean
          show_in_portfolio: boolean
          source_key: string | null
          storage_path: string
          title: string
          updated_at: string
          usage_locations: string[]
          watermarked_at: string | null
          watermarked_path: string | null
        }
        Insert: {
          alt_text?: string
          category: string
          created_at?: string
          created_by?: string | null
          focal_x?: number
          focal_y?: number
          id?: string
          is_active?: boolean
          is_featured?: boolean
          position?: number
          row_break?: boolean
          show_in_home?: boolean
          show_in_portfolio?: boolean
          source_key?: string | null
          storage_path: string
          title?: string
          updated_at?: string
          usage_locations?: string[]
          watermarked_at?: string | null
          watermarked_path?: string | null
        }
        Update: {
          alt_text?: string
          category?: string
          created_at?: string
          created_by?: string | null
          focal_x?: number
          focal_y?: number
          id?: string
          is_active?: boolean
          is_featured?: boolean
          position?: number
          row_break?: boolean
          show_in_home?: boolean
          show_in_portfolio?: boolean
          source_key?: string | null
          storage_path?: string
          title?: string
          updated_at?: string
          usage_locations?: string[]
          watermarked_at?: string | null
          watermarked_path?: string | null
        }
        Relationships: []
      }
      portfolio_project_items: {
        Row: {
          created_at: string
          display_order: number
          id: string
          media_item_id: string
          project_id: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          media_item_id: string
          project_id: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          media_item_id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_project_items_media_item_id_fkey"
            columns: ["media_item_id"]
            isOneToOne: false
            referencedRelation: "media_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portfolio_project_items_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "portfolio_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio_projects: {
        Row: {
          category: string
          cover_media_item_id: string | null
          created_at: string
          created_by: string | null
          display_order: number
          featured: boolean
          id: string
          published_at: string | null
          short_description: string
          slug: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          category: string
          cover_media_item_id?: string | null
          created_at?: string
          created_by?: string | null
          display_order?: number
          featured?: boolean
          id?: string
          published_at?: string | null
          short_description?: string
          slug: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          cover_media_item_id?: string | null
          created_at?: string
          created_by?: string | null
          display_order?: number
          featured?: boolean
          id?: string
          published_at?: string | null
          short_description?: string
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_projects_cover_media_item_id_fkey"
            columns: ["cover_media_item_id"]
            isOneToOne: false
            referencedRelation: "media_items"
            referencedColumns: ["id"]
          },
        ]
      }
      testimonial_invites: {
        Row: {
          client_label: string | null
          created_at: string
          created_by: string | null
          id: string
          media_item_id: string | null
          note: string | null
          phrase_text: string | null
          sent_at: string | null
          session_type: string | null
          token: string
          used_at: string | null
          used_by_testimonial_id: string | null
        }
        Insert: {
          client_label?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          media_item_id?: string | null
          note?: string | null
          phrase_text?: string | null
          sent_at?: string | null
          session_type?: string | null
          token: string
          used_at?: string | null
          used_by_testimonial_id?: string | null
        }
        Update: {
          client_label?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          media_item_id?: string | null
          note?: string | null
          phrase_text?: string | null
          sent_at?: string | null
          session_type?: string | null
          token?: string
          used_at?: string | null
          used_by_testimonial_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "testimonial_invites_media_item_id_fkey"
            columns: ["media_item_id"]
            isOneToOne: false
            referencedRelation: "media_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "testimonial_invites_used_by_testimonial_id_fkey"
            columns: ["used_by_testimonial_id"]
            isOneToOne: false
            referencedRelation: "testimonials"
            referencedColumns: ["id"]
          },
        ]
      }
      testimonials: {
        Row: {
          admin_notes: string | null
          approved_at: string | null
          client_name: string
          consent_to_publish: boolean
          consent_to_use_photo: boolean
          created_at: string
          display_order: number
          featured: boolean
          id: string
          media_item_id: string | null
          public_name: string
          session_type: string
          status: string
          testimonial_text: string
          updated_at: string
        }
        Insert: {
          admin_notes?: string | null
          approved_at?: string | null
          client_name: string
          consent_to_publish?: boolean
          consent_to_use_photo?: boolean
          created_at?: string
          display_order?: number
          featured?: boolean
          id?: string
          media_item_id?: string | null
          public_name: string
          session_type: string
          status?: string
          testimonial_text: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          approved_at?: string | null
          client_name?: string
          consent_to_publish?: boolean
          consent_to_use_photo?: boolean
          created_at?: string
          display_order?: number
          featured?: boolean
          id?: string
          media_item_id?: string | null
          public_name?: string
          session_type?: string
          status?: string
          testimonial_text?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "testimonials_media_item_id_fkey"
            columns: ["media_item_id"]
            isOneToOne: false
            referencedRelation: "media_items"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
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
      admin_get_guide_stats: {
        Args: never
        Returns: {
          attempts_total: number
          completions_total: number
          downloads_started_total: number
          guide_id: string
          unique_completed_visitors: number
          unique_download_visitors: number
        }[]
      }
      get_invite_preview: {
        Args: { _token: string }
        Returns: {
          client_first_name: string
          phrase_text: string
          session_type: string
          valid: boolean
          watermarked_path: string
        }[]
      }
      get_public_testimonials: {
        Args: never
        Returns: {
          approved_at: string
          consent_to_use_photo: boolean
          display_order: number
          featured: boolean
          id: string
          media_item_id: string
          public_name: string
          session_type: string
          testimonial_text: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_guide_stat: {
        Args: { _guide_id: string; _stat: string }
        Returns: undefined
      }
      public_guide_completion_counts: {
        Args: never
        Returns: {
          guide_id: string
          unique_completed_visitors: number
        }[]
      }
      submit_testimonial_with_invite: {
        Args: {
          _client_name: string
          _consent_to_use_photo: boolean
          _public_name: string
          _session_type: string
          _testimonial_text: string
          _token: string
        }
        Returns: string
      }
      validate_testimonial_invite: {
        Args: { _token: string }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
