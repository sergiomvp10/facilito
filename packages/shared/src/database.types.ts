export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      cities: {
        Row: {
          base_fare: number;
          bounds: unknown;
          center: unknown;
          commission_percentage: number;
          created_at: string;
          department: string;
          id: string;
          is_active: boolean;
          minimum_fare: number;
          name: string;
          per_km_rate: number;
          per_min_rate: number;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          base_fare: number;
          bounds: unknown;
          center: unknown;
          commission_percentage: number;
          created_at?: string;
          department?: string;
          id?: string;
          is_active?: boolean;
          minimum_fare?: number;
          name: string;
          per_km_rate: number;
          per_min_rate: number;
          slug: string;
          updated_at?: string;
        };
        Update: {
          base_fare?: number;
          bounds?: unknown;
          center?: unknown;
          commission_percentage?: number;
          created_at?: string;
          department?: string;
          id?: string;
          is_active?: boolean;
          minimum_fare?: number;
          name?: string;
          per_km_rate?: number;
          per_min_rate?: number;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      driver_profiles: {
        Row: {
          bre_b_key: string | null;
          city_id: string | null;
          contact_phone: string | null;
          created_at: string;
          credit_balance: number;
          current_location: unknown;
          data_consent_accepted: boolean;
          data_consent_accepted_at: string | null;
          email: string | null;
          id_back_url: string | null;
          id_front_url: string | null;
          id_issue_date: string | null;
          id_number: string | null;
          is_online: boolean;
          license_category: Database['public']['Enums']['license_category'] | null;
          license_number: string | null;
          license_url: string | null;
          location_updated_at: string | null;
          motorcycle_brand: string | null;
          motorcycle_color: string | null;
          motorcycle_model: string | null;
          motorcycle_photo_url: string | null;
          motorcycle_plate: string | null;
          motorcycle_year: number | null;
          nequi_phone: string | null;
          property_card_url: string | null;
          reference1_name: string | null;
          reference1_phone: string | null;
          reference2_name: string | null;
          reference2_phone: string | null;
          rejection_reason: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          selfie_url: string | null;
          soat_url: string | null;
          status: Database['public']['Enums']['driver_status'];
          tecno_url: string | null;
          updated_at: string;
          user_id: string;
          verification_checklist: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          bre_b_key?: string | null;
          city_id?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          credit_balance?: number;
          current_location?: unknown;
          data_consent_accepted?: boolean;
          data_consent_accepted_at?: string | null;
          email?: string | null;
          id_back_url?: string | null;
          id_front_url?: string | null;
          id_issue_date?: string | null;
          id_number?: string | null;
          is_online?: boolean;
          license_category?: Database['public']['Enums']['license_category'] | null;
          license_number?: string | null;
          license_url?: string | null;
          location_updated_at?: string | null;
          motorcycle_brand?: string | null;
          motorcycle_color?: string | null;
          motorcycle_model?: string | null;
          motorcycle_photo_url?: string | null;
          motorcycle_plate?: string | null;
          motorcycle_year?: number | null;
          nequi_phone?: string | null;
          property_card_url?: string | null;
          reference1_name?: string | null;
          reference1_phone?: string | null;
          reference2_name?: string | null;
          reference2_phone?: string | null;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          selfie_url?: string | null;
          soat_url?: string | null;
          status?: Database['public']['Enums']['driver_status'];
          tecno_url?: string | null;
          updated_at?: string;
          user_id: string;
          verification_checklist?: NonNullable<Json>;
        };
        Update: {
          bre_b_key?: string | null;
          city_id?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          credit_balance?: number;
          current_location?: unknown;
          data_consent_accepted?: boolean;
          data_consent_accepted_at?: string | null;
          email?: string | null;
          id_back_url?: string | null;
          id_front_url?: string | null;
          id_issue_date?: string | null;
          id_number?: string | null;
          is_online?: boolean;
          license_category?: Database['public']['Enums']['license_category'] | null;
          license_number?: string | null;
          license_url?: string | null;
          location_updated_at?: string | null;
          motorcycle_brand?: string | null;
          motorcycle_color?: string | null;
          motorcycle_model?: string | null;
          motorcycle_photo_url?: string | null;
          motorcycle_plate?: string | null;
          motorcycle_year?: number | null;
          nequi_phone?: string | null;
          property_card_url?: string | null;
          reference1_name?: string | null;
          reference1_phone?: string | null;
          reference2_name?: string | null;
          reference2_phone?: string | null;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          selfie_url?: string | null;
          soat_url?: string | null;
          status?: Database['public']['Enums']['driver_status'];
          tecno_url?: string | null;
          updated_at?: string;
          user_id?: string;
          verification_checklist?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: 'driver_profiles_city_id_fkey';
            columns: ['city_id'];
            isOneToOne: false;
            referencedRelation: 'cities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'driver_profiles_reviewed_by_fkey';
            columns: ['reviewed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'driver_profiles_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          active_mode: Database['public']['Enums']['app_mode'];
          avatar_url: string | null;
          created_at: string;
          full_name: string;
          id: string;
          passenger_rating_avg: number;
          passenger_rating_count: number;
          phone: string | null;
          rating_avg: number;
          rating_count: number;
          role: Database['public']['Enums']['user_role'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active_mode?: Database['public']['Enums']['app_mode'];
          avatar_url?: string | null;
          created_at?: string;
          full_name?: string;
          id: string;
          passenger_rating_avg?: number;
          passenger_rating_count?: number;
          phone?: string | null;
          rating_avg?: number;
          rating_count?: number;
          role?: Database['public']['Enums']['user_role'];
          updated_at?: string;
        };
        Update: {
          active_mode?: Database['public']['Enums']['app_mode'];
          avatar_url?: string | null;
          created_at?: string;
          full_name?: string;
          id?: string;
          passenger_rating_avg?: number;
          passenger_rating_count?: number;
          phone?: string | null;
          rating_avg?: number;
          rating_count?: number;
          role?: Database['public']['Enums']['user_role'];
          updated_at?: string;
        };
        Relationships: [];
      };
      push_tokens: {
        Row: {
          platform: string;
          token: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          platform: string;
          token: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          platform?: string;
          token?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'push_tokens_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      ride_notifications: {
        Row: {
          body: string;
          created_at: string;
          id: string;
          kind: Database['public']['Enums']['ride_notification_kind'];
          ride_id: string;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          id?: string;
          kind: Database['public']['Enums']['ride_notification_kind'];
          ride_id: string;
          title: string;
          user_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: string;
          kind?: Database['public']['Enums']['ride_notification_kind'];
          ride_id?: string;
          title?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'ride_notifications_ride_id_fkey';
            columns: ['ride_id'];
            isOneToOne: false;
            referencedRelation: 'rides';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'ride_notifications_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      rides: {
        Row: {
          accepted_at: string | null;
          arriving_at: string | null;
          cancellation_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          city_id: string;
          commission_amount: number | null;
          completed_at: string | null;
          created_at: string;
          dest_address: string;
          dest_lat: number;
          dest_lng: number;
          dest_location: unknown;
          distance_km: number;
          driver_comment: string | null;
          driver_id: string | null;
          driver_rated_at: string | null;
          driver_rating: number | null;
          duration_min: number;
          estimated_fare: number;
          final_fare: number | null;
          id: string;
          origin_address: string;
          origin_lat: number;
          origin_lng: number;
          origin_location: unknown;
          passenger_comment: string | null;
          passenger_id: string;
          passenger_rating: number | null;
          payment_method: Database['public']['Enums']['payment_method'];
          payment_status: Database['public']['Enums']['payment_status'];
          rated_at: string | null;
          started_at: string | null;
          status: Database['public']['Enums']['ride_status'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          arriving_at?: string | null;
          cancellation_reason?: string | null;
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          city_id: string;
          commission_amount?: number | null;
          completed_at?: string | null;
          created_at?: string;
          dest_address: string;
          dest_lat: number;
          dest_lng: number;
          dest_location: unknown;
          distance_km: number;
          driver_comment?: string | null;
          driver_id?: string | null;
          driver_rated_at?: string | null;
          driver_rating?: number | null;
          duration_min?: number;
          estimated_fare: number;
          final_fare?: number | null;
          id?: string;
          origin_address: string;
          origin_lat: number;
          origin_lng: number;
          origin_location: unknown;
          passenger_comment?: string | null;
          passenger_id: string;
          passenger_rating?: number | null;
          payment_method?: Database['public']['Enums']['payment_method'];
          payment_status?: Database['public']['Enums']['payment_status'];
          rated_at?: string | null;
          started_at?: string | null;
          status?: Database['public']['Enums']['ride_status'];
          updated_at?: string;
        };
        Update: {
          accepted_at?: string | null;
          arriving_at?: string | null;
          cancellation_reason?: string | null;
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          city_id?: string;
          commission_amount?: number | null;
          completed_at?: string | null;
          created_at?: string;
          dest_address?: string;
          dest_lat?: number;
          dest_lng?: number;
          dest_location?: unknown;
          distance_km?: number;
          driver_comment?: string | null;
          driver_id?: string | null;
          driver_rated_at?: string | null;
          driver_rating?: number | null;
          duration_min?: number;
          estimated_fare?: number;
          final_fare?: number | null;
          id?: string;
          origin_address?: string;
          origin_lat?: number;
          origin_lng?: number;
          origin_location?: unknown;
          passenger_comment?: string | null;
          passenger_id?: string;
          passenger_rating?: number | null;
          payment_method?: Database['public']['Enums']['payment_method'];
          payment_status?: Database['public']['Enums']['payment_status'];
          rated_at?: string | null;
          started_at?: string | null;
          status?: Database['public']['Enums']['ride_status'];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'rides_cancelled_by_fkey';
            columns: ['cancelled_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'rides_city_id_fkey';
            columns: ['city_id'];
            isOneToOne: false;
            referencedRelation: 'cities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'rides_driver_id_fkey';
            columns: ['driver_id'];
            isOneToOne: false;
            referencedRelation: 'driver_profiles';
            referencedColumns: ['user_id'];
          },
          {
            foreignKeyName: 'rides_passenger_id_fkey';
            columns: ['passenger_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      saved_places: {
        Row: {
          address: string;
          created_at: string;
          id: string;
          kind: Database['public']['Enums']['saved_place_kind'];
          last_used_at: string;
          lat: number;
          lng: number;
          title: string;
          user_id: string;
          uses: number;
        };
        ComputedFields: never;
        Insert: {
          address?: string;
          created_at?: string;
          id?: string;
          kind?: Database['public']['Enums']['saved_place_kind'];
          last_used_at?: string;
          lat: number;
          lng: number;
          title: string;
          user_id?: string;
          uses?: number;
        };
        Update: {
          address?: string;
          created_at?: string;
          id?: string;
          kind?: Database['public']['Enums']['saved_place_kind'];
          last_used_at?: string;
          lat?: number;
          lng?: number;
          title?: string;
          user_id?: string;
          uses?: number;
        };
        Relationships: [];
      };
      wallet_transactions: {
        Row: {
          amount: number;
          approved_by: string | null;
          created_at: string;
          driver_id: string;
          id: string;
          notes: string | null;
          payment_method: Database['public']['Enums']['wallet_payment_method'] | null;
          payment_reference: string | null;
          receipt_url: string | null;
          reviewed_at: string | null;
          ride_id: string | null;
          status: Database['public']['Enums']['wallet_transaction_status'];
          type: Database['public']['Enums']['wallet_transaction_type'];
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          approved_by?: string | null;
          created_at?: string;
          driver_id: string;
          id?: string;
          notes?: string | null;
          payment_method?: Database['public']['Enums']['wallet_payment_method'] | null;
          payment_reference?: string | null;
          receipt_url?: string | null;
          reviewed_at?: string | null;
          ride_id?: string | null;
          status?: Database['public']['Enums']['wallet_transaction_status'];
          type: Database['public']['Enums']['wallet_transaction_type'];
        };
        Update: {
          amount?: number;
          approved_by?: string | null;
          created_at?: string;
          driver_id?: string;
          id?: string;
          notes?: string | null;
          payment_method?: Database['public']['Enums']['wallet_payment_method'] | null;
          payment_reference?: string | null;
          receipt_url?: string | null;
          reviewed_at?: string | null;
          ride_id?: string | null;
          status?: Database['public']['Enums']['wallet_transaction_status'];
          type?: Database['public']['Enums']['wallet_transaction_type'];
        };
        Relationships: [
          {
            foreignKeyName: 'wallet_transactions_approved_by_fkey';
            columns: ['approved_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'wallet_transactions_driver_id_fkey';
            columns: ['driver_id'];
            isOneToOne: false;
            referencedRelation: 'driver_profiles';
            referencedColumns: ['user_id'];
          },
          {
            foreignKeyName: 'wallet_transactions_ride_id_fkey';
            columns: ['ride_id'];
            isOneToOne: false;
            referencedRelation: 'rides';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_ride: {
        Args: { p_ride_id: string };
        Returns: {
          accepted_at: string | null;
          arriving_at: string | null;
          cancellation_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          city_id: string;
          commission_amount: number | null;
          completed_at: string | null;
          created_at: string;
          dest_address: string;
          dest_lat: number;
          dest_lng: number;
          dest_location: unknown;
          distance_km: number;
          driver_comment: string | null;
          driver_id: string | null;
          driver_rated_at: string | null;
          driver_rating: number | null;
          duration_min: number;
          estimated_fare: number;
          final_fare: number | null;
          id: string;
          origin_address: string;
          origin_lat: number;
          origin_lng: number;
          origin_location: unknown;
          passenger_comment: string | null;
          passenger_id: string;
          passenger_rating: number | null;
          payment_method: Database['public']['Enums']['payment_method'];
          payment_status: Database['public']['Enums']['payment_status'];
          rated_at: string | null;
          started_at: string | null;
          status: Database['public']['Enums']['ride_status'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'rides';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_nearby_drivers: {
        Args: { p_lat: number; p_lng: number; p_radius_m?: number };
        Returns: {
          distance_m: number;
          full_name: string;
          motorcycle_plate: string;
          user_id: string;
        }[];
      };
      admin_review_driver: {
        Args: {
          p_checklist?: Json;
          p_driver_id: string;
          p_reason?: string;
          p_status: Database['public']['Enums']['driver_status'];
        };
        Returns: {
          bre_b_key: string | null;
          city_id: string | null;
          contact_phone: string | null;
          created_at: string;
          credit_balance: number;
          current_location: unknown;
          data_consent_accepted: boolean;
          data_consent_accepted_at: string | null;
          email: string | null;
          id_back_url: string | null;
          id_front_url: string | null;
          id_issue_date: string | null;
          id_number: string | null;
          is_online: boolean;
          license_category: Database['public']['Enums']['license_category'] | null;
          license_number: string | null;
          license_url: string | null;
          location_updated_at: string | null;
          motorcycle_brand: string | null;
          motorcycle_color: string | null;
          motorcycle_model: string | null;
          motorcycle_photo_url: string | null;
          motorcycle_plate: string | null;
          motorcycle_year: number | null;
          nequi_phone: string | null;
          property_card_url: string | null;
          reference1_name: string | null;
          reference1_phone: string | null;
          reference2_name: string | null;
          reference2_phone: string | null;
          rejection_reason: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          selfie_url: string | null;
          soat_url: string | null;
          status: Database['public']['Enums']['driver_status'];
          tecno_url: string | null;
          updated_at: string;
          user_id: string;
          verification_checklist: NonNullable<Json>;
        };
        SetofOptions: {
          from: '*';
          to: 'driver_profiles';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_review_wallet_transaction: {
        Args: { p_approve: boolean; p_notes?: string; p_transaction_id: string };
        Returns: {
          amount: number;
          approved_by: string | null;
          created_at: string;
          driver_id: string;
          id: string;
          notes: string | null;
          payment_method: Database['public']['Enums']['wallet_payment_method'] | null;
          payment_reference: string | null;
          receipt_url: string | null;
          reviewed_at: string | null;
          ride_id: string | null;
          status: Database['public']['Enums']['wallet_transaction_status'];
          type: Database['public']['Enums']['wallet_transaction_type'];
        };
        SetofOptions: {
          from: '*';
          to: 'wallet_transactions';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      cancel_ride: {
        Args: { p_reason?: string; p_ride_id: string };
        Returns: {
          accepted_at: string | null;
          arriving_at: string | null;
          cancellation_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          city_id: string;
          commission_amount: number | null;
          completed_at: string | null;
          created_at: string;
          dest_address: string;
          dest_lat: number;
          dest_lng: number;
          dest_location: unknown;
          distance_km: number;
          driver_comment: string | null;
          driver_id: string | null;
          driver_rated_at: string | null;
          driver_rating: number | null;
          duration_min: number;
          estimated_fare: number;
          final_fare: number | null;
          id: string;
          origin_address: string;
          origin_lat: number;
          origin_lng: number;
          origin_location: unknown;
          passenger_comment: string | null;
          passenger_id: string;
          passenger_rating: number | null;
          payment_method: Database['public']['Enums']['payment_method'];
          payment_status: Database['public']['Enums']['payment_status'];
          rated_at: string | null;
          started_at: string | null;
          status: Database['public']['Enums']['ride_status'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'rides';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      complete_ride: {
        Args: { p_ride_id: string };
        Returns: {
          accepted_at: string | null;
          arriving_at: string | null;
          cancellation_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          city_id: string;
          commission_amount: number | null;
          completed_at: string | null;
          created_at: string;
          dest_address: string;
          dest_lat: number;
          dest_lng: number;
          dest_location: unknown;
          distance_km: number;
          driver_comment: string | null;
          driver_id: string | null;
          driver_rated_at: string | null;
          driver_rating: number | null;
          duration_min: number;
          estimated_fare: number;
          final_fare: number | null;
          id: string;
          origin_address: string;
          origin_lat: number;
          origin_lng: number;
          origin_location: unknown;
          passenger_comment: string | null;
          passenger_id: string;
          passenger_rating: number | null;
          payment_method: Database['public']['Enums']['payment_method'];
          payment_status: Database['public']['Enums']['payment_status'];
          rated_at: string | null;
          started_at: string | null;
          status: Database['public']['Enums']['ride_status'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'rides';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      estimate_fare: {
        Args: {
          p_distance_km: number;
          p_duration_min?: number;
          p_origin_lat: number;
          p_origin_lng: number;
        };
        Returns: {
          city_id: string;
          city_name: string;
          estimated_fare: number;
        }[];
      };
      get_ride_driver: {
        Args: { p_ride_id: string };
        Returns: {
          avatar_url: string;
          bre_b_key: string;
          driver_id: string;
          full_name: string;
          lat: number;
          lng: number;
          location_updated_at: string;
          motorcycle_brand: string;
          motorcycle_color: string;
          motorcycle_model: string;
          motorcycle_plate: string;
          nequi_phone: string;
          phone: string;
          rating_avg: number;
          rating_count: number;
        }[];
      };
      get_ride_passenger: {
        Args: { p_ride_id: string };
        Returns: {
          avatar_url: string;
          full_name: string;
          passenger_id: string;
          phone: string;
          rating_avg: number;
          rating_count: number;
        }[];
      };
      get_user_rating: {
        Args: { p_role: string; p_user_id: string };
        Returns: {
          full_name: string;
          rating_avg: number;
          rating_count: number;
        }[];
      };
      get_user_reviews: {
        Args: { p_limit?: number; p_role: string; p_user_id: string };
        Returns: {
          author_name: string;
          comment: string;
          rated_at: string;
          rating: number;
        }[];
      };
      in_service_area: {
        Args: { p_lat: number; p_lng: number; p_pickup?: boolean };
        Returns: boolean;
      };
      nearest_driver_eta: { Args: { p_lat: number; p_lng: number }; Returns: number };
      rate_passenger: {
        Args: { p_comment?: string; p_rating: number; p_ride_id: string };
        Returns: {
          accepted_at: string | null;
          arriving_at: string | null;
          cancellation_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          city_id: string;
          commission_amount: number | null;
          completed_at: string | null;
          created_at: string;
          dest_address: string;
          dest_lat: number;
          dest_lng: number;
          dest_location: unknown;
          distance_km: number;
          driver_comment: string | null;
          driver_id: string | null;
          driver_rated_at: string | null;
          driver_rating: number | null;
          duration_min: number;
          estimated_fare: number;
          final_fare: number | null;
          id: string;
          origin_address: string;
          origin_lat: number;
          origin_lng: number;
          origin_location: unknown;
          passenger_comment: string | null;
          passenger_id: string;
          passenger_rating: number | null;
          payment_method: Database['public']['Enums']['payment_method'];
          payment_status: Database['public']['Enums']['payment_status'];
          rated_at: string | null;
          started_at: string | null;
          status: Database['public']['Enums']['ride_status'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'rides';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      rate_ride: {
        Args: { p_comment?: string; p_rating: number; p_ride_id: string };
        Returns: {
          accepted_at: string | null;
          arriving_at: string | null;
          cancellation_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          city_id: string;
          commission_amount: number | null;
          completed_at: string | null;
          created_at: string;
          dest_address: string;
          dest_lat: number;
          dest_lng: number;
          dest_location: unknown;
          distance_km: number;
          driver_comment: string | null;
          driver_id: string | null;
          driver_rated_at: string | null;
          driver_rating: number | null;
          duration_min: number;
          estimated_fare: number;
          final_fare: number | null;
          id: string;
          origin_address: string;
          origin_lat: number;
          origin_lng: number;
          origin_location: unknown;
          passenger_comment: string | null;
          passenger_id: string;
          passenger_rating: number | null;
          payment_method: Database['public']['Enums']['payment_method'];
          payment_status: Database['public']['Enums']['payment_status'];
          rated_at: string | null;
          started_at: string | null;
          status: Database['public']['Enums']['ride_status'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'rides';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      record_place_use: {
        Args: { p_address: string; p_lat: number; p_lng: number; p_title: string };
        Returns: string;
      };
      register_push_token: { Args: { p_platform: string; p_token: string }; Returns: undefined };
      set_driver_online: {
        Args: { p_online: boolean };
        Returns: {
          bre_b_key: string | null;
          city_id: string | null;
          contact_phone: string | null;
          created_at: string;
          credit_balance: number;
          current_location: unknown;
          data_consent_accepted: boolean;
          data_consent_accepted_at: string | null;
          email: string | null;
          id_back_url: string | null;
          id_front_url: string | null;
          id_issue_date: string | null;
          id_number: string | null;
          is_online: boolean;
          license_category: Database['public']['Enums']['license_category'] | null;
          license_number: string | null;
          license_url: string | null;
          location_updated_at: string | null;
          motorcycle_brand: string | null;
          motorcycle_color: string | null;
          motorcycle_model: string | null;
          motorcycle_photo_url: string | null;
          motorcycle_plate: string | null;
          motorcycle_year: number | null;
          nequi_phone: string | null;
          property_card_url: string | null;
          reference1_name: string | null;
          reference1_phone: string | null;
          reference2_name: string | null;
          reference2_phone: string | null;
          rejection_reason: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          selfie_url: string | null;
          soat_url: string | null;
          status: Database['public']['Enums']['driver_status'];
          tecno_url: string | null;
          updated_at: string;
          user_id: string;
          verification_checklist: NonNullable<Json>;
        };
        SetofOptions: {
          from: '*';
          to: 'driver_profiles';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      set_saved_place: {
        Args: {
          p_address: string;
          p_kind: Database['public']['Enums']['saved_place_kind'];
          p_lat: number;
          p_lng: number;
          p_title: string;
        };
        Returns: string;
      };
      unregister_push_token: { Args: { p_token: string }; Returns: undefined };
      update_driver_location: { Args: { p_lat: number; p_lng: number }; Returns: undefined };
      update_ride_destination: {
        Args: {
          p_dest_address: string;
          p_dest_lat: number;
          p_dest_lng: number;
          p_distance_km: number;
          p_duration_min?: number;
          p_ride_id: string;
        };
        Returns: {
          accepted_at: string | null;
          arriving_at: string | null;
          cancellation_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          city_id: string;
          commission_amount: number | null;
          completed_at: string | null;
          created_at: string;
          dest_address: string;
          dest_lat: number;
          dest_lng: number;
          dest_location: unknown;
          distance_km: number;
          driver_comment: string | null;
          driver_id: string | null;
          driver_rated_at: string | null;
          driver_rating: number | null;
          duration_min: number;
          estimated_fare: number;
          final_fare: number | null;
          id: string;
          origin_address: string;
          origin_lat: number;
          origin_lng: number;
          origin_location: unknown;
          passenger_comment: string | null;
          passenger_id: string;
          passenger_rating: number | null;
          payment_method: Database['public']['Enums']['payment_method'];
          payment_status: Database['public']['Enums']['payment_status'];
          rated_at: string | null;
          started_at: string | null;
          status: Database['public']['Enums']['ride_status'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'rides';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      update_ride_status: {
        Args: { p_ride_id: string; p_status: Database['public']['Enums']['ride_status'] };
        Returns: {
          accepted_at: string | null;
          arriving_at: string | null;
          cancellation_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          city_id: string;
          commission_amount: number | null;
          completed_at: string | null;
          created_at: string;
          dest_address: string;
          dest_lat: number;
          dest_lng: number;
          dest_location: unknown;
          distance_km: number;
          driver_comment: string | null;
          driver_id: string | null;
          driver_rated_at: string | null;
          driver_rating: number | null;
          duration_min: number;
          estimated_fare: number;
          final_fare: number | null;
          id: string;
          origin_address: string;
          origin_lat: number;
          origin_lng: number;
          origin_location: unknown;
          passenger_comment: string | null;
          passenger_id: string;
          passenger_rating: number | null;
          payment_method: Database['public']['Enums']['payment_method'];
          payment_status: Database['public']['Enums']['payment_status'];
          rated_at: string | null;
          started_at: string | null;
          status: Database['public']['Enums']['ride_status'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'rides';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      app_mode: 'passenger' | 'driver';
      driver_status: 'pending_verification' | 'active' | 'rejected' | 'suspended';
      license_category: 'A1' | 'A2';
      payment_method: 'cash' | 'nequi' | 'bre_b';
      payment_status: 'pending' | 'paid';
      ride_notification_kind:
        | 'driver_assigned'
        | 'driver_near'
        | 'driver_arrived'
        | 'driver_waiting'
        | 'trip_started'
        | 'trip_completed'
        | 'trip_cancelled';
      ride_status:
        'searching' | 'accepted' | 'arriving' | 'in_progress' | 'completed' | 'cancelled';
      saved_place_kind: 'home' | 'work' | 'frequent';
      user_role: 'passenger' | 'driver' | 'admin';
      wallet_payment_method: 'nequi' | 'bre_b' | 'cash_admin';
      wallet_transaction_status: 'pending' | 'approved' | 'rejected';
      wallet_transaction_type: 'credit_topup' | 'commission_deduction' | 'bonus' | 'adjustment';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_mode: ['passenger', 'driver'],
      driver_status: ['pending_verification', 'active', 'rejected', 'suspended'],
      license_category: ['A1', 'A2'],
      payment_method: ['cash', 'nequi', 'bre_b'],
      payment_status: ['pending', 'paid'],
      ride_notification_kind: [
        'driver_assigned',
        'driver_near',
        'driver_arrived',
        'driver_waiting',
        'trip_started',
        'trip_completed',
        'trip_cancelled',
      ],
      ride_status: ['searching', 'accepted', 'arriving', 'in_progress', 'completed', 'cancelled'],
      saved_place_kind: ['home', 'work', 'frequent'],
      user_role: ['passenger', 'driver', 'admin'],
      wallet_payment_method: ['nequi', 'bre_b', 'cash_admin'],
      wallet_transaction_status: ['pending', 'approved', 'rejected'],
      wallet_transaction_type: ['credit_topup', 'commission_deduction', 'bonus', 'adjustment'],
    },
  },
} as const;
