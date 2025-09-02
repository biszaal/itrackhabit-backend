// Database types for iTrackHabit Supabase backend
// This file can be auto-generated using: supabase gen types typescript --local

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          name: string
          email: string
          avatar_url: string | null
          subscription_status: 'free' | 'premium' | 'trial'
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          name: string
          email: string
          avatar_url?: string | null
          subscription_status?: 'free' | 'premium' | 'trial'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          email?: string
          avatar_url?: string | null
          subscription_status?: 'free' | 'premium' | 'trial'
          created_at?: string
          updated_at?: string
        }
      }
      habits: {
        Row: {
          id: string
          user_id: string
          title: string
          notes: string | null
          frequency: 'daily' | 'weekly' | 'custom'
          is_shared: boolean
          type: 'manual' | 'health' | 'location' | 'app_usage'
          health_config: any | null
          target_config: any | null
          created_at: string
          updated_at: string
          deleted_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          notes?: string | null
          frequency?: 'daily' | 'weekly' | 'custom'
          is_shared?: boolean
          type?: 'manual' | 'health' | 'location' | 'app_usage'
          health_config?: any | null
          target_config?: any | null
          created_at?: string
          updated_at?: string
          deleted_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          notes?: string | null
          frequency?: 'daily' | 'weekly' | 'custom'
          is_shared?: boolean
          type?: 'manual' | 'health' | 'location' | 'app_usage'
          health_config?: any | null
          target_config?: any | null
          created_at?: string
          updated_at?: string
          deleted_at?: string | null
        }
      }
      habit_progress: {
        Row: {
          id: string
          habit_id: string
          date: string
          status: 'done' | 'skip' | 'partial'
          current_value: number | null
          target_value: number | null
          unit: string | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          habit_id: string
          date: string
          status: 'done' | 'skip' | 'partial'
          current_value?: number | null
          target_value?: number | null
          unit?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          habit_id?: string
          date?: string
          status?: 'done' | 'skip' | 'partial'
          current_value?: number | null
          target_value?: number | null
          unit?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      friends: {
        Row: {
          id: string
          user_id: string
          friend_user_id: string
          status: 'pending' | 'accepted' | 'blocked'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          friend_user_id: string
          status?: 'pending' | 'accepted' | 'blocked'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          friend_user_id?: string
          status?: 'pending' | 'accepted' | 'blocked'
          created_at?: string
          updated_at?: string
        }
      }
      challenges: {
        Row: {
          id: string
          creator_id: string
          title: string
          description: string | null
          type: 'streak' | 'completion' | 'custom'
          habit_id: string | null
          start_date: string
          end_date: string
          members: string[]
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          creator_id: string
          title: string
          description?: string | null
          type: 'streak' | 'completion' | 'custom'
          habit_id?: string | null
          start_date: string
          end_date: string
          members?: string[]
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          creator_id?: string
          title?: string
          description?: string | null
          type?: 'streak' | 'completion' | 'custom'
          habit_id?: string | null
          start_date?: string
          end_date?: string
          members?: string[]
          created_at?: string
          updated_at?: string
        }
      }
      challenge_progress: {
        Row: {
          id: string
          challenge_id: string
          user_id: string
          score: number
          rank: number | null
          last_activity_date: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          challenge_id: string
          user_id: string
          score?: number
          rank?: number | null
          last_activity_date?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          challenge_id?: string
          user_id?: string
          score?: number
          rank?: number | null
          last_activity_date?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}