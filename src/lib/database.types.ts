export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          is_admin: boolean;
          pin: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          is_admin?: boolean;
          pin?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          is_admin?: boolean;
          pin?: string | null;
          created_at?: string;
        };
      };
      layouts: {
        Row: {
          id: string;
          name: string;
          description: string;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string;
          display_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string;
          display_order?: number;
          created_at?: string;
        };
      };
      tracks: {
        Row: {
          id: string;
          layout_id: string;
          track_number: number;
          track_name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          layout_id: string;
          track_number: number;
          track_name?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          layout_id?: string;
          track_number?: number;
          track_name?: string;
          created_at?: string;
        };
      };
      check_ins: {
        Row: {
          id: string;
          user_id: string;
          layout_id: string;
          track_id: string;
          checked_in_at: string;
          checked_out_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          layout_id: string;
          track_id: string;
          checked_in_at?: string;
          checked_out_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          layout_id?: string;
          track_id?: string;
          checked_in_at?: string;
          checked_out_at?: string | null;
        };
      };
      scheduled_visits: {
        Row: {
          id: string;
          user_id: string;
          layout_id: string;
          scheduled_date: string;
          start_time: string;
          end_time: string;
          notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          layout_id: string;
          scheduled_date: string;
          start_time: string;
          end_time: string;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          layout_id?: string;
          scheduled_date?: string;
          start_time?: string;
          end_time?: string;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
}
