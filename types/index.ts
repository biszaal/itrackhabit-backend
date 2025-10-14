// TypeScript type definitions for iTrackHabit Backend API

export interface ApiRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: any;
}

export interface ApiResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  created_at?: string;
}

export interface Habit {
  id: string;
  name: string;
  description: string;
  target_value: number;
  category: string;
  color: string;
  is_time_based: boolean;
  created_at: string;
  user_id?: string;
}

export interface HabitProgress {
  id: string;
  habit_id: string;
  user_id: string;
  value: number;
  notes?: string;
  created_at: string;
}

export interface Challenge {
  id: string;
  name: string;
  description: string;
  type: string;
  target_value: number;
  start_date: string;
  end_date: string;
  is_public: boolean;
  max_participants?: number;
  created_by: string;
  created_at: string;
}

export interface Friend {
  id: string;
  user_id: string;
  friend_id: string;
  status: 'pending' | 'accepted' | 'blocked';
  created_at: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ErrorResponse {
  error: string;
  message?: string;
}

export interface HealthResponse {
  status: string;
  message: string;
  timestamp: string;
}

// Request/Response types for different endpoints
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name?: string;
}

export interface CreateHabitRequest {
  name: string;
  description: string;
  target_value: number;
  category: string;
  color: string;
  is_time_based: boolean;
}

export interface CreateProgressRequest {
  value: number;
  notes?: string;
}
