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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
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
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action_type: string
          actor_id: string | null
          actor_name: string
          created_at: string | null
          description: string | null
          entity_id: string | null
          entity_name: string | null
          entity_type: string
          id: string
          metadata: Json | null
        }
        Insert: {
          action_type: string
          actor_id?: string | null
          actor_name: string
          created_at?: string | null
          description?: string | null
          entity_id?: string | null
          entity_name?: string | null
          entity_type: string
          id?: string
          metadata?: Json | null
        }
        Update: {
          action_type?: string
          actor_id?: string | null
          actor_name?: string
          created_at?: string | null
          description?: string | null
          entity_id?: string | null
          entity_name?: string | null
          entity_type?: string
          id?: string
          metadata?: Json | null
        }
        Relationships: []
      }
      contacts: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string | null
          email_verification_status: string | null
          firm_id: string | null
          firm_name: string | null
          id: string
          linkedin: string | null
          name: string
          role_category: string | null
          title: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          email_verification_status?: string | null
          firm_id?: string | null
          firm_name?: string | null
          id?: string
          linkedin?: string | null
          name: string
          role_category?: string | null
          title?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          email_verification_status?: string | null
          firm_id?: string | null
          firm_name?: string | null
          id?: string
          linkedin?: string | null
          name?: string
          role_category?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contacts_firm_id_fkey"
            columns: ["firm_id"]
            isOneToOne: false
            referencedRelation: "firms"
            referencedColumns: ["id"]
          },
        ]
      }
      firms: {
        Row: {
          aum: string | null
          check_size: string | null
          city: string | null
          color: string | null
          country: string | null
          created_at: string | null
          enrichment_state: string | null
          id: string
          industry_focus: string | null
          internal_notes: string | null
          name: string
          primary_contact_id: string | null
          stage: string | null
          status: string | null
          symbol: string | null
          website: string | null
        }
        Insert: {
          aum?: string | null
          check_size?: string | null
          city?: string | null
          color?: string | null
          country?: string | null
          created_at?: string | null
          enrichment_state?: string | null
          id?: string
          industry_focus?: string | null
          internal_notes?: string | null
          name: string
          primary_contact_id?: string | null
          stage?: string | null
          status?: string | null
          symbol?: string | null
          website?: string | null
        }
        Update: {
          aum?: string | null
          check_size?: string | null
          city?: string | null
          color?: string | null
          country?: string | null
          created_at?: string | null
          enrichment_state?: string | null
          id?: string
          industry_focus?: string | null
          internal_notes?: string | null
          name?: string
          primary_contact_id?: string | null
          stage?: string | null
          status?: string | null
          symbol?: string | null
          website?: string | null
        }
        Relationships: []
      }
      portfolio_companies: {
        Row: {
          created_at: string | null
          entry_date: string | null
          exit_date: string | null
          firm_id: string | null
          id: string
          name: string
          sector: string | null
          status: string | null
        }
        Insert: {
          created_at?: string | null
          entry_date?: string | null
          exit_date?: string | null
          firm_id?: string | null
          id?: string
          name: string
          sector?: string | null
          status?: string | null
        }
        Update: {
          created_at?: string | null
          entry_date?: string | null
          exit_date?: string | null
          firm_id?: string | null
          id?: string
          name?: string
          sector?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_companies_firm_id_fkey"
            columns: ["firm_id"]
            isOneToOne: false
            referencedRelation: "firms"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_list_items: {
        Row: {
          added_at: string | null
          entity_id: string
          id: string
          list_id: string | null
        }
        Insert: {
          added_at?: string | null
          entity_id: string
          id?: string
          list_id?: string | null
        }
        Update: {
          added_at?: string | null
          entity_id?: string
          id?: string
          list_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "saved_list_items_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "saved_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_lists: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          entity_type: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          entity_type: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          entity_type?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      search_presets: {
        Row: {
          created_at: string | null
          created_by: string | null
          entity_type: string
          filter_snapshot: Json | null
          id: string
          is_shared: boolean | null
          name: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          entity_type: string
          filter_snapshot?: Json | null
          id?: string
          is_shared?: boolean | null
          name: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          entity_type?: string
          filter_snapshot?: Json | null
          id?: string
          is_shared?: boolean | null
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      search_firms: {
        Args: {
          p_query?: string | null
          p_industry?: string | null
          p_country?: string | null
          p_stage?: string | null
          p_limit?: number
          p_offset?: number
        }
        Returns: Json
      }
      search_contacts: {
        Args: {
          p_query?: string | null
          p_firm_id?: string | null
          p_role_category?: string | null
          p_limit?: number
          p_offset?: number
        }
        Returns: Json
      }
      get_firm_detail: {
        Args: { p_firm_id: string }
        Returns: Json
      }
      log_activity: {
        Args: {
          p_action_type: string
          p_entity_type: string
          p_entity_id?: string | null
          p_entity_name?: string | null
          p_description?: string | null
          p_metadata?: Json | null
        }
        Returns: undefined
      }
      add_to_saved_list: {
        Args: { p_list_id: string; p_entity_id: string }
        Returns: undefined
      }
      remove_from_saved_list: {
        Args: { p_list_id: string; p_entity_id: string }
        Returns: undefined
      }
      generate_api_key: {
        Args: { p_name: string }
        Returns: Json
      }
      revoke_api_key: {
        Args: { p_id: string }
        Returns: undefined
      }
      list_api_keys: {
        Args: Record<string, never>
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
