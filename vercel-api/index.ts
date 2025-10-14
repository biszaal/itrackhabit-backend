// TypeScript Vercel serverless function for iTrackHabit Backend API
import { 
  ApiRequest, 
  ApiResponse, 
  AuthResponse, 
  ErrorResponse, 
  HealthResponse,
  LoginRequest,
  RegisterRequest,
  CreateHabitRequest
} from '../types/index.js';
import { ApiService } from '../services/ApiService.js';

export default function handler(req: ApiRequest, res: ApiResponse): void {
  const apiService = ApiService.getInstance();
  
  // Enable CORS
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET,OPTIONS,PATCH,DELETE,POST,PUT"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  const { pathname } = new URL(req.url, `http://${req.headers.host}`);

  // Health check
  if (pathname === "/health" || pathname === "/api/health") {
    const healthResponse: HealthResponse = apiService.getHealth();
    return res.status(200).json(healthResponse);
  }

  // Auth endpoints
  if (pathname === "/api/auth/login" && req.method === "POST") {
    try {
      const credentials: LoginRequest = req.body;
      const authResponse: AuthResponse = apiService.login(credentials);
      return res.status(200).json(authResponse);
    } catch (error) {
      const errorResponse: ErrorResponse = {
        error: error instanceof Error ? error.message : "Login failed",
      };
      return res.status(400).json(errorResponse);
    }
  }

  if (pathname === "/api/auth/register" && req.method === "POST") {
    try {
      const userData: RegisterRequest = req.body;
      const authResponse: AuthResponse = apiService.register(userData);
      return res.status(201).json(authResponse);
    } catch (error) {
      const errorResponse: ErrorResponse = {
        error: error instanceof Error ? error.message : "Registration failed",
      };
      return res.status(400).json(errorResponse);
    }
  }

  if (pathname === "/api/auth/me" && req.method === "GET") {
    const user = apiService.getCurrentUser();
    return res.status(200).json({ user });
  }

  // Habits endpoints
  if (pathname === "/api/habits" && req.method === "GET") {
    const habits = apiService.getHabits();
    return res.status(200).json(habits);
  }

  if (pathname === "/api/habits" && req.method === "POST") {
    const habitData: CreateHabitRequest = req.body;
    const newHabit = apiService.createHabit(habitData);
    return res.status(201).json(newHabit);
  }

  // User profile
  if (pathname === "/api/users/profile" && req.method === "GET") {
    const user = apiService.getUserProfile();
    return res.status(200).json(user);
  }

  // Friends
  if (pathname === "/api/friends" && req.method === "GET") {
    const friends = apiService.getFriends();
    return res.status(200).json(friends);
  }

  // Challenges
  if (pathname === "/api/challenges" && req.method === "GET") {
    const challenges = apiService.getChallenges();
    return res.status(200).json(challenges);
  }

  if (pathname === "/api/challenges/active" && req.method === "GET") {
    const challenges = apiService.getActiveChallenges();
    return res.status(200).json(challenges);
  }

  if (pathname === "/api/challenges/available" && req.method === "GET") {
    const challenges = apiService.getAvailableChallenges();
    return res.status(200).json(challenges);
  }

  // Default response
  const errorResponse: ErrorResponse = {
    error: "Not Found",
    message: "Endpoint not found",
  };
  res.status(404).json({
    ...errorResponse,
    path: pathname,
    method: req.method,
  });
}
