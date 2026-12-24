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
      cart_holds: {
        Row: {
          created_at: string
          expires_at: string
          product_id: string
          token: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          product_id: string
          token: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          product_id?: string
          token?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cart_holds_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          price: number
          product_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          order_id: string
          price: number
          product_id: string
          title: string
        }
        Update: {
          id?: string
          order_id?: string
          price?: number
          product_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          changed_by_name: string
          id: string
          order_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          changed_by_name?: string
          id?: string
          order_id: string
          status: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          changed_by_name?: string
          id?: string
          order_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address: Json | null
          created_at: string
          delivery_method: string
          id: string
          observation: string
          pickup_by: string | null
          shipping: number
          status: string
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: Json | null
          created_at?: string
          delivery_method: string
          id?: string
          observation?: string
          pickup_by?: string | null
          shipping?: number
          status?: string
          total?: number
          user_id: string
        }
        Update: {
          address?: Json | null
          created_at?: string
          delivery_method?: string
          id?: string
          observation?: string
          pickup_by?: string | null
          shipping?: number
          status?: string
          total?: number
          user_id?: string
        }
        Relationships: []
      }
      product_costs: {
        Row: {
          cost_price: number
          product_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost_price?: number
          product_id: string
          updated_at?: string
        }
        Update: {
          cost_price?: number
          product_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_costs_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          archived: boolean
          category: string
          created_at: string
          description: string
          destaque: boolean
          estado: string | null
          handle: string
          id: string
          images: string[]
          measures: NonNullable<Json>
          novidade: boolean
          peca: string | null
          price: number
          provador: boolean
          sold_at: string | null
          sold_price: number | null
          status: string
          tamanho: string | null
          tipo: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          category?: string
          created_at?: string
          description?: string
          destaque?: boolean
          estado?: string | null
          handle: string
          id?: string
          images?: string[]
          measures?: NonNullable<Json>
          novidade?: boolean
          peca?: string | null
          price?: number
          provador?: boolean
          sold_at?: string | null
          sold_price?: number | null
          status?: string
          tamanho?: string | null
          tipo?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          archived?: boolean
          category?: string
          created_at?: string
          description?: string
          destaque?: boolean
          estado?: string | null
          handle?: string
          id?: string
          images?: string[]
          measures?: NonNullable<Json>
          novidade?: boolean
          peca?: string | null
          price?: number
          provador?: boolean
          sold_at?: string | null
          sold_price?: number | null
          status?: string
          tamanho?: string | null
          tipo?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          cpf: string
          created_at: string
          id: string
          nome: string
          telefone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cpf?: string
          created_at?: string
          id: string
          nome?: string
          telefone?: string
          updated_at?: string
        }
        Update: {
          cpf?: string
          created_at?: string
          id?: string
          nome?: string
          telefone?: string
          updated_at?: string
        }
        Relationships: []
      }
      store_settings: {
        Row: {
          id: number
          pickup_areas: string
          pix_holder: string
          pix_key: string
          updated_at: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          pickup_areas?: string
          pix_holder?: string
          pix_key?: string
          updated_at?: string
          whatsapp?: string
        }
        Update: {
          id?: number
          pickup_areas?: string
          pix_holder?: string
          pix_key?: string
          updated_at?: string
          whatsapp?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      visitor_sessions: {
        Row: {
          active_seconds: number
          id: string
          last_seen_at: string
          started_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active_seconds?: number
          id: string
          last_seen_at?: string
          started_at?: string
          user_id?: string | null
        }
        Update: {
          active_seconds?: number
          id?: string
          last_seen_at?: string
          started_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visitor_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_active_holds: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          customer_id: string
          email: string
          expires_at: string
          nome: string
          price: number
          product_id: string
          telefone: string
          title: string
        }[]
      }
      admin_delete_order: { Args: { _order_id: string }; Returns: undefined }
      admin_save_product: {
        Args: { _cost: number; _id: string; _product: Json }
        Returns: string
      }
      admin_visit_report: {
        Args: { _day?: string; _month: string; _offset?: number }
        Returns: Json
      }
      cancel_my_order: { Args: { _order_id: string }; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      held_product_ids: { Args: { _token: string }; Returns: string[] }
      hold_product: {
        Args: { _product_id: string; _token: string }
        Returns: string
      }
      normalize_customer_phone: { Args: { value: string }; Returns: string }
      place_order:
        | {
            Args: {
              _address: Json
              _delivery: string
              _pickup_by: string
              _product_ids: string[]
            }
            Returns: string
          }
        | {
            Args: {
              _address: Json
              _delivery: string
              _expected_items_total: number
              _pickup_by: string
              _product_ids: string[]
            }
            Returns: string
          }
      record_visit: {
        Args: { _active_seconds?: number; _token: string }
        Returns: boolean
      }
      release_hold: {
        Args: { _product_id: string; _token: string }
        Returns: undefined
      }
      shipping_quote: { Args: { _cep: string }; Returns: number }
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
