export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          auth_user_id: string | null;
          display_name: string;
          first_name: string | null;
          last_name: string | null;
          job_title: string | null;
          department: string | null;
          avatar_url: string | null;
          email: string | null;
          telegram: string | null;
          timezone: string;
          note: string | null;
          role: "owner" | "admin" | "member";
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["profiles"]["Row"]> & {
          display_name: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>;
      };
      availability_slots: {
        Row: {
          id: string;
          profile_id: string;
          weekday: number;
          start_time: string;
          end_time: string;
          max_hours: number | null;
          note: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          weekday: number;
          start_time: string;
          end_time: string;
          max_hours?: number | null;
          note?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["availability_slots"]["Insert"]>;
      };
      tasks: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          department: string | null;
          status: string;
          priority: string;
          estimated_hours: number | null;
          created_by: string | null;
          start_date: string | null;
          due_date: string | null;
          scheduled_date: string | null;
          scheduled_start: string | null;
          scheduled_end: string | null;
          links: Json;
          materials: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          department?: string | null;
          status?: string;
          priority?: string;
          estimated_hours?: number | null;
          created_by?: string | null;
          start_date?: string | null;
          due_date?: string | null;
          scheduled_date?: string | null;
          scheduled_start?: string | null;
          scheduled_end?: string | null;
          links?: Json;
          materials?: string | null;
          completed_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["tasks"]["Insert"]>;
      };
      task_assignees: {
        Row: {
          id: string;
          task_id: string;
          profile_id: string;
          assigned_at: string;
        };
        Insert: {
          id?: string;
          task_id: string;
          profile_id: string;
          assigned_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["task_assignees"]["Insert"]>;
      };
      task_comments: {
        Row: {
          id: string;
          task_id: string;
          author_id: string;
          content: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          task_id: string;
          author_id: string;
          content: string;
        };
        Update: Partial<Database["public"]["Tables"]["task_comments"]["Insert"]>;
      };
      notifications: {
        Row: {
          id: string;
          profile_id: string;
          type: string;
          title: string;
          message: string;
          related_task_id: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          type: string;
          title: string;
          message: string;
          related_task_id?: string | null;
          is_read?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["notifications"]["Row"]>;
      };
      activity_log: {
        Row: {
          id: string;
          actor_id: string | null;
          entity_type: string;
          entity_id: string;
          action: string;
          changes: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_id?: string | null;
          entity_type: string;
          entity_id: string;
          action: string;
          changes?: Json;
        };
        Update: Partial<Database["public"]["Tables"]["activity_log"]["Insert"]>;
      };
    };
  };
};
