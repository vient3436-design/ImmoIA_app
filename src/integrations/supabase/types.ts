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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ai_conversations: {
        Row: {
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string | null
          owner_id: string
          property_id: string
          tenant_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          owner_id: string
          property_id: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          owner_id?: string
          property_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      imm_post_comments: {
        Row: {
          author_id: string
          content: string
          created_at: string
          id: string
          likes_count: number
          parent_id: string | null
          post_id: string
          status: string
          updated_at: string
        }
        Insert: {
          author_id: string
          content: string
          created_at?: string
          id?: string
          likes_count?: number
          parent_id?: string | null
          post_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          content?: string
          created_at?: string
          id?: string
          likes_count?: number
          parent_id?: string | null
          post_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "imm_post_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "imm_post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "imm_post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "imm_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      imm_post_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "imm_post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "imm_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      imm_post_reports: {
        Row: {
          created_at: string
          description: string | null
          id: string
          post_id: string
          reason: string
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          post_id: string
          reason: string
          reporter_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          post_id?: string
          reason?: string
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "imm_post_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "imm_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      imm_post_saves: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "imm_post_saves_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "imm_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      imm_post_shares: {
        Row: {
          created_at: string
          id: string
          platform: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          platform: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          platform?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "imm_post_shares_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "imm_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      imm_posts: {
        Row: {
          ai_score: number
          author_id: string
          author_type: string
          category: string
          city: string | null
          comments_count: number
          content: string
          created_at: string
          id: string
          is_pinned: boolean
          is_pro_post: boolean
          is_sponsored: boolean
          likes_count: number
          link_url: string | null
          media_urls: string[] | null
          neighborhood: string | null
          post_type: string
          reports_count: number
          saves_count: number
          shares_count: number
          status: string
          updated_at: string
        }
        Insert: {
          ai_score?: number
          author_id: string
          author_type?: string
          category?: string
          city?: string | null
          comments_count?: number
          content: string
          created_at?: string
          id?: string
          is_pinned?: boolean
          is_pro_post?: boolean
          is_sponsored?: boolean
          likes_count?: number
          link_url?: string | null
          media_urls?: string[] | null
          neighborhood?: string | null
          post_type?: string
          reports_count?: number
          saves_count?: number
          shares_count?: number
          status?: string
          updated_at?: string
        }
        Update: {
          ai_score?: number
          author_id?: string
          author_type?: string
          category?: string
          city?: string | null
          comments_count?: number
          content?: string
          created_at?: string
          id?: string
          is_pinned?: boolean
          is_pro_post?: boolean
          is_sponsored?: boolean
          likes_count?: number
          link_url?: string | null
          media_urls?: string[] | null
          neighborhood?: string | null
          post_type?: string
          reports_count?: number
          saves_count?: number
          shares_count?: number
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      imm_pro_accounts: {
        Row: {
          company_name: string | null
          created_at: string
          id: string
          is_premium: boolean
          is_verified: boolean
          license_number: string | null
          monthly_post_limit: number
          posts_this_month: number
          premium_expires_at: string | null
          pro_type: string
          updated_at: string
          user_id: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          company_name?: string | null
          created_at?: string
          id?: string
          is_premium?: boolean
          is_verified?: boolean
          license_number?: string | null
          monthly_post_limit?: number
          posts_this_month?: number
          premium_expires_at?: string | null
          pro_type: string
          updated_at?: string
          user_id: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          company_name?: string | null
          created_at?: string
          id?: string
          is_premium?: boolean
          is_verified?: boolean
          license_number?: string | null
          monthly_post_limit?: number
          posts_this_month?: number
          premium_expires_at?: string | null
          pro_type?: string
          updated_at?: string
          user_id?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      message_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          message_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          is_read: boolean | null
          media_metadata: Json | null
          media_url: string | null
          message_type: string
          sender_id: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          is_read?: boolean | null
          media_metadata?: Json | null
          media_url?: string | null
          message_type?: string
          sender_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          is_read?: boolean | null
          media_metadata?: Json | null
          media_url?: string | null
          message_type?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_history: {
        Row: {
          channel: string
          content: string | null
          id: string
          is_read: boolean | null
          metadata: Json | null
          notification_type: string
          read_at: string | null
          sent_at: string
          title: string
          user_id: string
        }
        Insert: {
          channel: string
          content?: string | null
          id?: string
          is_read?: boolean | null
          metadata?: Json | null
          notification_type: string
          read_at?: string | null
          sent_at?: string
          title: string
          user_id: string
        }
        Update: {
          channel?: string
          content?: string | null
          id?: string
          is_read?: boolean | null
          metadata?: Json | null
          notification_type?: string
          read_at?: string | null
          sent_at?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          created_at: string
          digest_frequency: string | null
          email_marketing: boolean | null
          email_new_inquiry: boolean | null
          email_new_message: boolean | null
          email_property_views: boolean | null
          email_recommendations: boolean | null
          email_weekly_digest: boolean | null
          id: string
          push_marketing: boolean | null
          push_new_inquiry: boolean | null
          push_new_message: boolean | null
          push_property_views: boolean | null
          push_recommendations: boolean | null
          quiet_hours_enabled: boolean | null
          quiet_hours_end: string | null
          quiet_hours_start: string | null
          sms_new_inquiry: boolean | null
          sms_new_message: boolean | null
          sms_urgent_only: boolean | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          digest_frequency?: string | null
          email_marketing?: boolean | null
          email_new_inquiry?: boolean | null
          email_new_message?: boolean | null
          email_property_views?: boolean | null
          email_recommendations?: boolean | null
          email_weekly_digest?: boolean | null
          id?: string
          push_marketing?: boolean | null
          push_new_inquiry?: boolean | null
          push_new_message?: boolean | null
          push_property_views?: boolean | null
          push_recommendations?: boolean | null
          quiet_hours_enabled?: boolean | null
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          sms_new_inquiry?: boolean | null
          sms_new_message?: boolean | null
          sms_urgent_only?: boolean | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          digest_frequency?: string | null
          email_marketing?: boolean | null
          email_new_inquiry?: boolean | null
          email_new_message?: boolean | null
          email_property_views?: boolean | null
          email_recommendations?: boolean | null
          email_weekly_digest?: boolean | null
          id?: string
          push_marketing?: boolean | null
          push_new_inquiry?: boolean | null
          push_new_message?: boolean | null
          push_property_views?: boolean | null
          push_recommendations?: boolean | null
          quiet_hours_enabled?: boolean | null
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          sms_new_inquiry?: boolean | null
          sms_new_message?: boolean | null
          sms_urgent_only?: boolean | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      onboarding_status: {
        Row: {
          completed_at: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
          version: number
        }
        Insert: {
          completed_at?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          completed_at?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          budget_max: number | null
          budget_min: number | null
          city: string | null
          created_at: string | null
          email_verified: boolean | null
          full_name: string | null
          id: string
          is_verified: boolean | null
          move_in_timeline: string | null
          phone: string | null
          phone_verified: boolean | null
          preferred_amenities: string[] | null
          preferred_listing_types: string[] | null
          preferred_neighborhoods: string[] | null
          preferred_property_types: string[] | null
          updated_at: string | null
          user_id: string
          user_type: Database["public"]["Enums"]["user_type"] | null
          whatsapp_number: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          budget_max?: number | null
          budget_min?: number | null
          city?: string | null
          created_at?: string | null
          email_verified?: boolean | null
          full_name?: string | null
          id?: string
          is_verified?: boolean | null
          move_in_timeline?: string | null
          phone?: string | null
          phone_verified?: boolean | null
          preferred_amenities?: string[] | null
          preferred_listing_types?: string[] | null
          preferred_neighborhoods?: string[] | null
          preferred_property_types?: string[] | null
          updated_at?: string | null
          user_id: string
          user_type?: Database["public"]["Enums"]["user_type"] | null
          whatsapp_number?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          budget_max?: number | null
          budget_min?: number | null
          city?: string | null
          created_at?: string | null
          email_verified?: boolean | null
          full_name?: string | null
          id?: string
          is_verified?: boolean | null
          move_in_timeline?: string | null
          phone?: string | null
          phone_verified?: boolean | null
          preferred_amenities?: string[] | null
          preferred_listing_types?: string[] | null
          preferred_neighborhoods?: string[] | null
          preferred_property_types?: string[] | null
          updated_at?: string | null
          user_id?: string
          user_type?: Database["public"]["Enums"]["user_type"] | null
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      properties: {
        Row: {
          address: string | null
          amenities: string[] | null
          area: number | null
          available_from: string | null
          available_to: string | null
          bathrooms: number | null
          bedrooms: number | null
          city: string
          created_at: string | null
          deposit: number | null
          description: string | null
          floor_number: number | null
          id: string
          images: string[] | null
          is_available: boolean | null
          is_published: boolean | null
          is_verified: boolean | null
          latitude: number | null
          listing_type: Database["public"]["Enums"]["listing_type"]
          longitude: number | null
          min_stay_days: number | null
          neighborhood: string | null
          owner_id: string
          price: number
          price_unit: string
          property_type: Database["public"]["Enums"]["property_type"]
          rules: string[] | null
          title: string
          total_floors: number | null
          updated_at: string | null
          view_count: number | null
          whatsapp_enabled: boolean | null
        }
        Insert: {
          address?: string | null
          amenities?: string[] | null
          area?: number | null
          available_from?: string | null
          available_to?: string | null
          bathrooms?: number | null
          bedrooms?: number | null
          city: string
          created_at?: string | null
          deposit?: number | null
          description?: string | null
          floor_number?: number | null
          id?: string
          images?: string[] | null
          is_available?: boolean | null
          is_published?: boolean | null
          is_verified?: boolean | null
          latitude?: number | null
          listing_type?: Database["public"]["Enums"]["listing_type"]
          longitude?: number | null
          min_stay_days?: number | null
          neighborhood?: string | null
          owner_id: string
          price: number
          price_unit?: string
          property_type?: Database["public"]["Enums"]["property_type"]
          rules?: string[] | null
          title: string
          total_floors?: number | null
          updated_at?: string | null
          view_count?: number | null
          whatsapp_enabled?: boolean | null
        }
        Update: {
          address?: string | null
          amenities?: string[] | null
          area?: number | null
          available_from?: string | null
          available_to?: string | null
          bathrooms?: number | null
          bedrooms?: number | null
          city?: string
          created_at?: string | null
          deposit?: number | null
          description?: string | null
          floor_number?: number | null
          id?: string
          images?: string[] | null
          is_available?: boolean | null
          is_published?: boolean | null
          is_verified?: boolean | null
          latitude?: number | null
          listing_type?: Database["public"]["Enums"]["listing_type"]
          longitude?: number | null
          min_stay_days?: number | null
          neighborhood?: string | null
          owner_id?: string
          price?: number
          price_unit?: string
          property_type?: Database["public"]["Enums"]["property_type"]
          rules?: string[] | null
          title?: string
          total_floors?: number | null
          updated_at?: string | null
          view_count?: number | null
          whatsapp_enabled?: boolean | null
        }
        Relationships: []
      }
      property_favorites: {
        Row: {
          created_at: string | null
          id: string
          property_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          property_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          property_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_favorites_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      property_inquiries: {
        Row: {
          created_at: string | null
          id: string
          is_read: boolean | null
          message: string
          move_in_date: string | null
          property_id: string
          sender_email: string
          sender_id: string | null
          sender_name: string
          sender_phone: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message: string
          move_in_date?: string | null
          property_id: string
          sender_email: string
          sender_id?: string | null
          sender_name: string
          sender_phone?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message?: string
          move_in_date?: string | null
          property_id?: string
          sender_email?: string
          sender_id?: string | null
          sender_name?: string
          sender_phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "property_inquiries_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      property_reviews: {
        Row: {
          comment: string | null
          created_at: string | null
          id: string
          property_id: string
          rating: number
          reviewer_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string | null
          id?: string
          property_id: string
          rating: number
          reviewer_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          id?: string
          property_id?: string
          rating?: number
          reviewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_reviews_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      property_verifications: {
        Row: {
          address_verified: boolean | null
          created_at: string
          duplicate_images_found: boolean | null
          field_visit_agent: string | null
          field_visit_date: string | null
          has_field_visit: boolean | null
          has_gps_location: boolean | null
          has_original_photos: boolean | null
          has_utility_bill: boolean | null
          has_video: boolean | null
          id: string
          property_id: string
          status: Database["public"]["Enums"]["verification_status"] | null
          updated_at: string
          user_id: string
          verification_report: Json | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          address_verified?: boolean | null
          created_at?: string
          duplicate_images_found?: boolean | null
          field_visit_agent?: string | null
          field_visit_date?: string | null
          has_field_visit?: boolean | null
          has_gps_location?: boolean | null
          has_original_photos?: boolean | null
          has_utility_bill?: boolean | null
          has_video?: boolean | null
          id?: string
          property_id: string
          status?: Database["public"]["Enums"]["verification_status"] | null
          updated_at?: string
          user_id: string
          verification_report?: Json | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          address_verified?: boolean | null
          created_at?: string
          duplicate_images_found?: boolean | null
          field_visit_agent?: string | null
          field_visit_date?: string | null
          has_field_visit?: boolean | null
          has_gps_location?: boolean | null
          has_original_photos?: boolean | null
          has_utility_bill?: boolean | null
          has_video?: boolean | null
          id?: string
          property_id?: string
          status?: Database["public"]["Enums"]["verification_status"] | null
          updated_at?: string
          user_id?: string
          verification_report?: Json | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "property_verifications_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: true
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      property_views: {
        Row: {
          id: string
          property_id: string
          session_id: string | null
          source: string | null
          user_id: string | null
          view_duration_seconds: number | null
          viewed_at: string
        }
        Insert: {
          id?: string
          property_id: string
          session_id?: string | null
          source?: string | null
          user_id?: string | null
          view_duration_seconds?: number | null
          viewed_at?: string
        }
        Update: {
          id?: string
          property_id?: string
          session_id?: string | null
          source?: string | null
          user_id?: string | null
          view_duration_seconds?: number | null
          viewed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_views_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      testimonial_likes: {
        Row: {
          created_at: string
          id: string
          testimonial_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          testimonial_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          testimonial_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "testimonial_likes_testimonial_id_fkey"
            columns: ["testimonial_id"]
            isOneToOne: false
            referencedRelation: "testimonials"
            referencedColumns: ["id"]
          },
        ]
      }
      testimonials: {
        Row: {
          content: string
          created_at: string
          id: string
          is_approved: boolean
          likes_count: number
          rating: number
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_approved?: boolean
          likes_count?: number
          rating?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_approved?: boolean
          likes_count?: number
          rating?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      trust_score_history: {
        Row: {
          change_amount: number
          change_reason: string
          created_at: string
          id: string
          new_score: number
          previous_score: number
          user_id: string
        }
        Insert: {
          change_amount: number
          change_reason: string
          created_at?: string
          id?: string
          new_score: number
          previous_score: number
          user_id: string
        }
        Update: {
          change_amount?: number
          change_reason?: string
          created_at?: string
          id?: string
          new_score?: number
          previous_score?: number
          user_id?: string
        }
        Relationships: []
      }
      user_blacklist: {
        Row: {
          added_by: string | null
          created_at: string
          email: string | null
          id: string
          phone: string | null
          reason: string
          user_id: string
        }
        Insert: {
          added_by?: string | null
          created_at?: string
          email?: string | null
          id?: string
          phone?: string | null
          reason: string
          user_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          email?: string | null
          id?: string
          phone?: string | null
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      user_reports: {
        Row: {
          action_taken: string | null
          created_at: string
          description: string | null
          evidence_urls: string[] | null
          id: string
          reason: string
          reported_property_id: string | null
          reported_user_id: string | null
          reporter_id: string
          resolution_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["verification_status"] | null
          trust_score_impact: number | null
        }
        Insert: {
          action_taken?: string | null
          created_at?: string
          description?: string | null
          evidence_urls?: string[] | null
          id?: string
          reason: string
          reported_property_id?: string | null
          reported_user_id?: string | null
          reporter_id: string
          resolution_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["verification_status"] | null
          trust_score_impact?: number | null
        }
        Update: {
          action_taken?: string | null
          created_at?: string
          description?: string | null
          evidence_urls?: string[] | null
          id?: string
          reason?: string
          reported_property_id?: string | null
          reported_user_id?: string | null
          reporter_id?: string
          resolution_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["verification_status"] | null
          trust_score_impact?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "user_reports_reported_property_id_fkey"
            columns: ["reported_property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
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
      user_verifications: {
        Row: {
          account_type: Database["public"]["Enums"]["account_type"]
          business_verified: boolean | null
          cancellation_count: number | null
          created_at: string
          current_level: Database["public"]["Enums"]["verification_level"]
          email_verified: boolean | null
          has_real_photo: boolean | null
          id: string
          identity_document_verified: boolean | null
          interview_completed: boolean | null
          is_suspended: boolean | null
          level_1_completed_at: string | null
          level_1_status:
            | Database["public"]["Enums"]["verification_status"]
            | null
          level_2_completed_at: string | null
          level_2_eligible_at: string | null
          level_2_status:
            | Database["public"]["Enums"]["verification_status"]
            | null
          level_3_completed_at: string | null
          level_3_eligible_at: string | null
          level_3_status:
            | Database["public"]["Enums"]["verification_status"]
            | null
          level_4_completed_at: string | null
          level_4_eligible_at: string | null
          level_4_status:
            | Database["public"]["Enums"]["verification_status"]
            | null
          negative_reviews_count: number | null
          phone_verified: boolean | null
          positive_reviews_count: number | null
          reports_count: number | null
          response_rate: number | null
          selfie_verified: boolean | null
          signature_verified: boolean | null
          suspended_at: string | null
          suspension_reason: string | null
          trust_score: number
          updated_at: string
          user_id: string
        }
        Insert: {
          account_type?: Database["public"]["Enums"]["account_type"]
          business_verified?: boolean | null
          cancellation_count?: number | null
          created_at?: string
          current_level?: Database["public"]["Enums"]["verification_level"]
          email_verified?: boolean | null
          has_real_photo?: boolean | null
          id?: string
          identity_document_verified?: boolean | null
          interview_completed?: boolean | null
          is_suspended?: boolean | null
          level_1_completed_at?: string | null
          level_1_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
          level_2_completed_at?: string | null
          level_2_eligible_at?: string | null
          level_2_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
          level_3_completed_at?: string | null
          level_3_eligible_at?: string | null
          level_3_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
          level_4_completed_at?: string | null
          level_4_eligible_at?: string | null
          level_4_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
          negative_reviews_count?: number | null
          phone_verified?: boolean | null
          positive_reviews_count?: number | null
          reports_count?: number | null
          response_rate?: number | null
          selfie_verified?: boolean | null
          signature_verified?: boolean | null
          suspended_at?: string | null
          suspension_reason?: string | null
          trust_score?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          account_type?: Database["public"]["Enums"]["account_type"]
          business_verified?: boolean | null
          cancellation_count?: number | null
          created_at?: string
          current_level?: Database["public"]["Enums"]["verification_level"]
          email_verified?: boolean | null
          has_real_photo?: boolean | null
          id?: string
          identity_document_verified?: boolean | null
          interview_completed?: boolean | null
          is_suspended?: boolean | null
          level_1_completed_at?: string | null
          level_1_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
          level_2_completed_at?: string | null
          level_2_eligible_at?: string | null
          level_2_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
          level_3_completed_at?: string | null
          level_3_eligible_at?: string | null
          level_3_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
          level_4_completed_at?: string | null
          level_4_eligible_at?: string | null
          level_4_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
          negative_reviews_count?: number | null
          phone_verified?: boolean | null
          positive_reviews_count?: number | null
          reports_count?: number | null
          response_rate?: number | null
          selfie_verified?: boolean | null
          signature_verified?: boolean | null
          suspended_at?: string | null
          suspension_reason?: string | null
          trust_score?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      verification_documents: {
        Row: {
          auto_analysis_result: Json | null
          created_at: string
          document_type: Database["public"]["Enums"]["document_type"]
          duplicate_detected: boolean | null
          face_match_score: number | null
          file_name: string | null
          file_url: string
          id: string
          rejection_reason: string | null
          status: Database["public"]["Enums"]["verification_status"] | null
          updated_at: string
          user_id: string
          verification_id: string
          verification_level: Database["public"]["Enums"]["verification_level"]
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          auto_analysis_result?: Json | null
          created_at?: string
          document_type: Database["public"]["Enums"]["document_type"]
          duplicate_detected?: boolean | null
          face_match_score?: number | null
          file_name?: string | null
          file_url: string
          id?: string
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["verification_status"] | null
          updated_at?: string
          user_id: string
          verification_id: string
          verification_level: Database["public"]["Enums"]["verification_level"]
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          auto_analysis_result?: Json | null
          created_at?: string
          document_type?: Database["public"]["Enums"]["document_type"]
          duplicate_detected?: boolean | null
          face_match_score?: number | null
          file_name?: string | null
          file_url?: string
          id?: string
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["verification_status"] | null
          updated_at?: string
          user_id?: string
          verification_id?: string
          verification_level?: Database["public"]["Enums"]["verification_level"]
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "verification_documents_verification_id_fkey"
            columns: ["verification_id"]
            isOneToOne: false
            referencedRelation: "user_verifications"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_post_ai_score: {
        Args: {
          p_comments: number
          p_created_at: string
          p_is_pro: boolean
          p_is_verified_author: boolean
          p_likes: number
          p_reports: number
          p_shares: number
        }
        Returns: number
      }
      calculate_trust_score: { Args: { p_user_id: string }; Returns: number }
      check_level_eligibility: { Args: { p_user_id: string }; Returns: Json }
      current_user_has_role: {
        Args: { _role: Database["public"]["Enums"]["app_role"] }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      recalculate_trust_score: { Args: { p_user_id: string }; Returns: number }
    }
    Enums: {
      account_type: "owner" | "agent" | "agency"
      app_role: "admin" | "moderator" | "user"
      document_type:
        | "id_card"
        | "passport"
        | "selfie_with_id"
        | "digital_signature"
        | "property_photo"
        | "property_video"
        | "utility_bill"
        | "business_register"
        | "management_mandate"
        | "other"
      listing_type: "rent" | "sale" | "colocation" | "short_term"
      property_type: "studio" | "apartment" | "house" | "room" | "villa"
      user_type: "seeker" | "owner" | "both"
      verification_level: "level_1" | "level_2" | "level_3" | "level_4"
      verification_status: "pending" | "approved" | "rejected" | "expired"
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
      account_type: ["owner", "agent", "agency"],
      app_role: ["admin", "moderator", "user"],
      document_type: [
        "id_card",
        "passport",
        "selfie_with_id",
        "digital_signature",
        "property_photo",
        "property_video",
        "utility_bill",
        "business_register",
        "management_mandate",
        "other",
      ],
      listing_type: ["rent", "sale", "colocation", "short_term"],
      property_type: ["studio", "apartment", "house", "room", "villa"],
      user_type: ["seeker", "owner", "both"],
      verification_level: ["level_1", "level_2", "level_3", "level_4"],
      verification_status: ["pending", "approved", "rejected", "expired"],
    },
  },
} as const
