// TypeScript API Service for iTrackHabit Backend
import { 
  User, 
  Habit, 
  Challenge, 
  AuthResponse, 
  ErrorResponse, 
  HealthResponse,
  LoginRequest,
  RegisterRequest,
  CreateHabitRequest
} from '../types/index.js';

export class ApiService {
  private static instance: ApiService;
  
  private constructor() {}
  
  public static getInstance(): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService();
    }
    return ApiService.instance;
  }

  // Health check
  public getHealth(): HealthResponse {
    return {
      status: "ok",
      message: "iTrackHabit Backend API",
      timestamp: new Date().toISOString(),
    };
  }

  // Authentication methods
  public login(credentials: LoginRequest): AuthResponse {
    const { email, password } = credentials;
    
    if (!email || !password) {
      throw new Error("Email and password required");
    }

    return {
      token: "mock-jwt-token-" + Date.now(),
      user: {
        id: "demo-user",
        email: email,
        name: "Demo User",
      },
    };
  }

  public register(userData: RegisterRequest): AuthResponse {
    const { email, password, name } = userData;
    
    if (!email || !password) {
      throw new Error("Email and password required");
    }

    return {
      token: "mock-jwt-token-" + Date.now(),
      user: {
        id: "demo-user",
        email: email,
        name: name || "Demo User",
      },
    };
  }

  public getCurrentUser(): User {
    return {
      id: "demo-user",
      email: "demo@example.com",
      name: "Demo User",
    };
  }

  // Habits methods
  public getHabits(): Habit[] {
    return [
      {
        id: "1",
        name: "Drink Water",
        description: "Stay hydrated",
        target_value: 8,
        category: "Health",
        color: "#4CAF50",
        is_time_based: false,
        created_at: new Date().toISOString(),
      },
      {
        id: "2",
        name: "Exercise",
        description: "Daily workout",
        target_value: 30,
        category: "Fitness",
        color: "#2196F3",
        is_time_based: true,
        created_at: new Date().toISOString(),
      },
    ];
  }

  public createHabit(habitData: CreateHabitRequest): Habit {
    return {
      id: Date.now().toString(),
      ...habitData,
      created_at: new Date().toISOString(),
    };
  }

  // User profile
  public getUserProfile(): User {
    return {
      id: "demo-user",
      email: "demo@example.com",
      name: "Demo User",
      created_at: new Date().toISOString(),
    };
  }

  // Friends
  public getFriends(): any[] {
    return [];
  }

  // Challenges
  public getChallenges(): Challenge[] {
    return [];
  }

  public getActiveChallenges(): Challenge[] {
    return [];
  }

  public getAvailableChallenges(): Challenge[] {
    return [];
  }
}
