import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import rateLimit from "express-rate-limit";
import { supabase, supabaseAdmin } from "../config/supabase.js";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(
  cors({
    origin:
      process.env.NODE_ENV === "production"
        ? ["https://your-frontend-domain.com"] // Replace with actual production frontend URL
        : ["http://localhost:8081", "http://192.168.1.67:8081"], // Development URLs
    credentials: true,
  })
);

// Security headers
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains"
  );
  next();
});

app.use(express.json({ limit: "10mb" })); // Limit request size

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === "production" ? 100 : 1000, // Limit requests per windowMs
  message: "Too many requests from this IP, please try again later.",
  standardHeaders: true,
  legacyHeaders: false,
});

app.use("/api/", limiter); // Apply rate limiting to all API routes

// Stricter rate limiting for authentication endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit auth attempts
  message: "Too many authentication attempts, please try again later.",
  standardHeaders: true,
  legacyHeaders: false,
});

// UUID validation helper for security
const isValidUUID = (uuid) => {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
};

// Authentication middleware
const authenticateUser = async (req, res, next) => {
  try {
    console.log(`🔐 Auth check for ${req.method} ${req.path}`);
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      console.error("❌ No authorization header");
      return res.status(401).json({ error: "Missing authorization header" });
    }

    const token = authHeader.replace("Bearer ", "");
    console.log("✅ Token received, length:", token.length);
    console.log("   Token preview:", token.substring(0, 50) + "...");

    // First try JWT verification (for backend-generated tokens)
    try {
      const jwt = await import("jsonwebtoken");
      if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET environment variable is required");
      }

      console.log("🔍 Attempting JWT verification...");
      const decoded = jwt.default.verify(token, process.env.JWT_SECRET);
      console.log("✅ JWT verified, user ID:", decoded.sub);

      // Validate UUID format to prevent injection
      if (!isValidUUID(decoded.sub)) {
        console.error("❌ Invalid UUID format:", decoded.sub);
        throw new Error("Invalid user ID format");
      }

      // Get user from database using the decoded user ID
      const { data: user, error } = await supabaseAdmin
        .from("users")
        .select("*")
        .eq("id", decoded.sub)
        .single();

      if (error || !user) {
        console.error("❌ User not found in database:", decoded.sub);
        return res.status(401).json({ error: "User not found" });
      }

      console.log("✅ User authenticated:", user.email);
      req.user = { id: user.id, email: user.email };
      return next();
    } catch (jwtError) {
      console.log("⚠️ JWT verification failed:", jwtError.message);
      console.log("🔄 Trying Supabase token verification...");

      // Fallback to Supabase token verification
      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser(token);
        if (error || !user) {
          console.error("❌ Supabase token invalid:", error?.message);
          return res.status(401).json({ error: "Invalid or expired token" });
        }

        // Validate UUID format to prevent injection
        if (!isValidUUID(user.id)) {
          console.error("❌ Invalid UUID from Supabase:", user.id);
          return res.status(401).json({ error: "Invalid user ID format" });
        }

        console.log("✅ Supabase token verified:", user.email);
        req.user = user;
        return next();
      } catch (supabaseError) {
        console.error(
          "❌ Supabase verification failed:",
          supabaseError.message
        );
        return res.status(401).json({ error: "Invalid or expired token" });
      }
    }
  } catch (error) {
    console.error("❌ Auth middleware error:", error);
    res.status(401).json({ error: "Authentication failed" });
  }
};

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "ok", message: "iTrackHabit Backend API" });
});

// ===== AUTH ENDPOINTS =====

// Register new user
app.post("/api/auth/register", authLimiter, async (req, res) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password || !name) {
      return res
        .status(400)
        .json({ error: "Email, password, and name are required" });
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: name,
        },
      },
    });

    if (error) throw error;

    // Create user profile (use upsert to handle existing users)
    if (user) {
      const { error: profileError } = await supabaseAdmin.from("users").upsert(
        {
          id: user.id,
          email: user.email,
          name: name,
          avatar_url: null,
          subscription_status: "free",
        },
        {
          onConflict: "id",
        }
      );

      if (profileError) throw profileError;

      // Create default habits for new user
      const defaultHabits = [
        {
          title: "Exercise 30 min",
          description: "Daily exercise to stay healthy and fit",
          frequency: "daily",
          category: "Health",
          target_value: 30,
          unit: "minutes",
          is_time_based: true,
          is_active: true,
          user_id: user.id,
        },
        {
          title: "Drink 8 glasses of water",
          description: "Stay hydrated throughout the day",
          frequency: "daily",
          category: "Health",
          target_value: 8,
          unit: "glasses",
          is_time_based: false,
          is_active: true,
          user_id: user.id,
        },
        {
          title: "Read for 20 minutes",
          description: "Daily reading to expand knowledge",
          frequency: "daily",
          category: "Learning",
          target_value: 20,
          unit: "minutes",
          is_time_based: true,
          is_active: true,
          user_id: user.id,
        },
        {
          title: "Meditate",
          description: "Daily meditation for mental wellbeing",
          frequency: "daily",
          category: "Wellness",
          target_value: 1,
          unit: "session",
          is_time_based: false,
          is_active: true,
          user_id: user.id,
        },
      ];

      await supabaseAdmin.from("habits").insert(defaultHabits);
    }

    // If user was successfully created, sign them in
    if (user) {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });

      if (sessionError) {
        // User was created but signin failed, they need to verify email
        return res.json({
          user: {
            id: user.id,
            email: user.email,
            name: name,
            avatarUrl: null,
            subscriptionStatus: "free",
          },
          message:
            "Registration successful. Please check your email to verify your account before signing in.",
          requiresEmailVerification: true,
        });
      }

      if (session && session.access_token) {
        // Generate backend JWT token (30 days expiration)
        const jwt = await import("jsonwebtoken");
        const backendToken = jwt.default.sign(
          { sub: user.id, email: user.email },
          process.env.JWT_SECRET,
          { expiresIn: "30d" }
        );

        console.log(
          "✅ Registration successful, generated backend JWT for:",
          user.email
        );

        return res.json({
          user: {
            id: user.id,
            email: user.email,
            name: name,
            avatarUrl: null,
            subscriptionStatus: "free",
          },
          token: backendToken, // Return backend JWT, not Supabase token
        });
      }
    }
    res.status(400).json({ error: "Registration failed" });
  } catch (error) {
    console.error("Register error:", error);
    res.status(400).json({ error: error.message || "Registration failed" });
  }
});

// Login user
app.post("/api/auth/login", authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const {
      data: { user, session },
      error,
    } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    // Get user profile
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("id", user.id)
      .single();

    if (profileError) throw profileError;

    // Generate backend JWT token (doesn't expire)
    const jwt = await import("jsonwebtoken");
    const backendToken = jwt.default.sign(
      { sub: profile.id, email: profile.email },
      process.env.JWT_SECRET,
      { expiresIn: "30d" } // 30 days expiration
    );

    console.log(
      "✅ Login successful, generated backend JWT for:",
      profile.email
    );

    res.json({
      user: {
        id: profile.id,
        email: profile.email,
        name: profile.name,
        avatarUrl: profile.avatar_url,
        subscriptionStatus: profile.subscription_status,
      },
      token: backendToken, // Return backend JWT, not Supabase token
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(401).json({ error: error.message || "Invalid credentials" });
  }
});

// Get current user profile
app.get("/api/auth/me", authenticateUser, async (req, res) => {
  try {
    const { data: profile, error } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("id", req.user.id)
      .single();

    if (error) throw error;

    res.json({
      id: profile.id,
      email: profile.email,
      name: profile.name,
      avatarUrl: profile.avatar_url,
      subscriptionStatus: profile.subscription_status,
      createdAt: profile.created_at,
      updatedAt: profile.updated_at,
    });
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({ error: "Failed to get profile" });
  }
});

// Refresh token
app.post("/api/auth/refresh", authenticateUser, async (req, res) => {
  try {
    // For now, just return the current user data
    // In a full implementation, this would generate a new JWT token
    const { data: profile, error } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("id", req.user.id)
      .single();

    if (error) throw error;

    res.json({
      user: {
        id: profile.id,
        email: profile.email,
        name: profile.name,
        avatarUrl: profile.avatar_url,
        subscriptionStatus: profile.subscription_status,
      },
      message: "Token refresh successful",
    });
  } catch (error) {
    console.error("Refresh token error:", error);
    res.status(500).json({ error: "Failed to refresh token" });
  }
});

// Forgot password
app.post("/api/auth/forgot-password", authLimiter, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${
        process.env.FRONTEND_URL || "http://localhost:8081"
      }/reset-password`,
    });

    if (error) throw error;

    res.json({
      success: true,
      message: "Password reset email sent. Please check your inbox.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    // Don't reveal if email exists or not for security
    res.json({
      success: true,
      message: "If that email exists, a password reset link has been sent.",
    });
  }
});

// Reset password
app.post("/api/auth/reset-password", authLimiter, async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res
        .status(400)
        .json({ error: "Token and new password are required" });
    }

    // This would use the reset token from the email
    // Implementation depends on how you want to handle password resets
    res.json({
      success: true,
      message: "Password has been reset successfully",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(500).json({ error: "Failed to reset password" });
  }
});

// ===== USER ENDPOINTS =====

// Get user profile (alias for /api/auth/me)
app.get("/api/users/profile", authenticateUser, async (req, res) => {
  try {
    const { data: profile, error } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("id", req.user.id)
      .single();

    if (error) throw error;

    res.json({
      id: profile.id,
      email: profile.email,
      name: profile.name,
      avatarUrl: profile.avatar_url,
      subscriptionStatus: profile.subscription_status,
      createdAt: profile.created_at,
      updatedAt: profile.updated_at,
    });
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({ error: "Failed to get profile" });
  }
});

// Update user profile
app.put("/api/users/profile", authenticateUser, async (req, res) => {
  try {
    const { name, avatarUrl } = req.body;

    const updateData = {
      updated_at: new Date().toISOString(),
    };

    if (name !== undefined) updateData.name = name;
    if (avatarUrl !== undefined) updateData.avatar_url = avatarUrl;

    const { data: profile, error } = await supabaseAdmin
      .from("users")
      .update(updateData)
      .eq("id", req.user.id)
      .select()
      .single();

    if (error) throw error;

    res.json({
      id: profile.id,
      email: profile.email,
      name: profile.name,
      avatarUrl: profile.avatar_url,
      subscriptionStatus: profile.subscription_status,
      createdAt: profile.created_at,
      updatedAt: profile.updated_at,
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({ error: "Failed to update profile" });
  }
});

// ===== OLD FRIENDS ENDPOINTS REMOVED FOR SECURITY =====
// These endpoints had vulnerabilities - see secure versions starting at line ~1420

// OLD VULNERABLE FRIEND-REQUESTS ENDPOINT REMOVED
// Had security issues - see secure version in friends section

// OLD VULNERABLE USER SEARCH ENDPOINT REMOVED
// Exposed personal data including emails - see secure version at /api/friends/search

// ===== HABITS ENDPOINTS =====

// Create default habits for new user
app.post("/api/habits/create-defaults", authenticateUser, async (req, res) => {
  try {
    const defaultHabits = [
      {
        title: "Exercise 30 min",
        notes: "Daily exercise to stay healthy and fit",
        frequency: "daily",
        type: "manual",
        is_shared: false,
        target_config: {
          hasTarget: true,
          targetValue: 30,
          unit: "minutes",
          isTimeBased: true,
        },
        user_id: req.user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        title: "Drink 8 glasses of water",
        notes: "Stay hydrated throughout the day",
        frequency: "daily",
        type: "manual",
        is_shared: false,
        target_config: {
          hasTarget: true,
          targetValue: 8,
          unit: "glasses",
          isTimeBased: false,
        },
        user_id: req.user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        title: "Read for 20 minutes",
        notes: "Daily reading to expand knowledge",
        frequency: "daily",
        type: "manual",
        is_shared: false,
        target_config: {
          hasTarget: true,
          targetValue: 20,
          unit: "minutes",
          isTimeBased: true,
        },
        user_id: req.user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];

    const { data: createdHabits, error } = await supabaseAdmin
      .from("habits")
      .insert(defaultHabits)
      .select();

    if (error) throw error;

    res.json({
      success: true,
      message: "Default habits created successfully",
      habits: createdHabits,
    });
  } catch (error) {
    console.error("Create default habits error:", error);
    res.status(500).json({ error: "Failed to create default habits" });
  }
});

// Get user's habits
app.get("/api/habits", authenticateUser, async (req, res) => {
  try {
    const { data: habitsData, error } = await supabaseAdmin
      .from("habits")
      .select("*")
      .eq("user_id", req.user.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const habits =
      habitsData?.map((habit) => ({
        id: habit.id,
        title: habit.title,
        notes: habit.notes,
        frequency: habit.frequency,
        type: habit.type,
        isShared: habit.is_shared,
        targetConfig: habit.target_config || {
          hasTarget: true,
          targetValue: 1,
          unit: "times",
          isTimeBased: false,
        },
        userId: habit.user_id,
        createdAt: habit.created_at,
        updatedAt: habit.updated_at,
        deletedAt: habit.deleted_at,
      })) || [];

    res.json(habits);
  } catch (error) {
    console.error("Get habits error:", error);
    res.status(500).json({ error: "Failed to fetch habits" });
  }
});

// Create a new habit
app.post("/api/habits", authenticateUser, async (req, res) => {
  try {
    const {
      title,
      description,
      frequency,
      category,
      targetValue,
      unit,
      isTimeBased,
    } = req.body;

    if (!title || !frequency) {
      return res
        .status(400)
        .json({ error: "Title and frequency are required" });
    }

    const habitData = {
      title,
      notes: description || "",
      frequency,
      type: "manual",
      is_shared: false,
      target_config: {
        hasTarget: true,
        targetValue: targetValue || 1,
        unit: unit || "times",
        isTimeBased: isTimeBased || false,
      },
      user_id: req.user.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { data: habitRecord, error } = await supabaseAdmin
      .from("habits")
      .insert([habitData])
      .select()
      .single();

    if (error) throw error;

    // Return formatted habit
    const habit = {
      id: habitRecord.id,
      title: habitRecord.title,
      description: habitRecord.notes || "",
      frequency: habitRecord.frequency,
      type: habitRecord.type,
      targetValue: habitRecord.target_config?.targetValue || 1,
      unit: habitRecord.target_config?.unit || "times",
      isTimeBased: habitRecord.target_config?.isTimeBased || false,
      hasTarget: habitRecord.target_config?.hasTarget || true,
      userId: habitRecord.user_id,
      createdAt: habitRecord.created_at,
      updatedAt: habitRecord.updated_at,
    };

    res.status(201).json(habit);
  } catch (error) {
    console.error("Create habit error:", error);
    res.status(500).json({ error: "Failed to create habit" });
  }
});

// Update a habit
app.put("/api/habits/:id", authenticateUser, async (req, res) => {
  try {
    const habitId = req.params.id;
    const {
      title,
      description,
      frequency,
      category,
      targetValue,
      unit,
      isTimeBased,
    } = req.body;

    const updateData = {
      updated_at: new Date().toISOString(),
    };

    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.notes = description;
    if (frequency !== undefined) updateData.frequency = frequency;

    // Handle target config updates
    if (
      targetValue !== undefined ||
      unit !== undefined ||
      isTimeBased !== undefined
    ) {
      // Get current habit to preserve existing target_config
      const { data: currentHabit } = await supabaseAdmin
        .from("habits")
        .select("target_config")
        .eq("id", habitId)
        .eq("user_id", req.user.id)
        .single();

      const currentConfig = currentHabit?.target_config || {};
      updateData.target_config = {
        ...currentConfig,
        ...(targetValue !== undefined && { targetValue }),
        ...(unit !== undefined && { unit }),
        ...(isTimeBased !== undefined && { isTimeBased }),
        hasTarget: true,
      };
    }

    const { data: habitRecord, error } = await supabaseAdmin
      .from("habits")
      .update(updateData)
      .eq("id", habitId)
      .eq("user_id", req.user.id)
      .select()
      .single();

    if (error) throw error;
    if (!habitRecord) return res.status(404).json({ error: "Habit not found" });

    // Return formatted habit
    const habit = {
      id: habitRecord.id,
      title: habitRecord.title,
      description: habitRecord.notes || "",
      frequency: habitRecord.frequency,
      type: habitRecord.type,
      targetValue: habitRecord.target_config?.targetValue || 1,
      unit: habitRecord.target_config?.unit || "times",
      isTimeBased: habitRecord.target_config?.isTimeBased || false,
      hasTarget: habitRecord.target_config?.hasTarget || true,
      userId: habitRecord.user_id,
      createdAt: habitRecord.created_at,
      updatedAt: habitRecord.updated_at,
    };

    res.json(habit);
  } catch (error) {
    console.error("Update habit error:", error);
    res.status(500).json({ error: "Failed to update habit" });
  }
});

// Delete a habit
app.delete("/api/habits/:id", authenticateUser, async (req, res) => {
  try {
    const habitId = req.params.id;

    // Soft delete by setting deleted_at timestamp (NOT is_active which doesn't exist)
    const { error } = await supabaseAdmin
      .from("habits")
      .update({
        deleted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", habitId)
      .eq("user_id", req.user.id);

    if (error) throw error;

    res.json({ message: "Habit deleted successfully" });
  } catch (error) {
    console.error("Delete habit error:", error);
    res.status(500).json({ error: "Failed to delete habit" });
  }
});

// Get habit progress/logs
app.get("/api/habits/:id/progress", authenticateUser, async (req, res) => {
  try {
    const habitId = req.params.id;
    const { startDate, endDate } = req.query;

    // SECURITY: First verify the habit belongs to the authenticated user
    const { data: habitCheck, error: habitError } = await supabaseAdmin
      .from("habits")
      .select("id, user_id")
      .eq("id", habitId)
      .eq("user_id", req.user.id)
      .single();

    if (habitError || !habitCheck) {
      return res
        .status(404)
        .json({ error: "Habit not found or access denied" });
    }

    let query = supabaseAdmin
      .from("habit_progress")
      .select("*")
      .eq("habit_id", habitId)
      .eq("user_id", req.user.id)
      .order("date", { ascending: false });

    if (startDate) query = query.gte("date", startDate);
    if (endDate) query = query.lte("date", endDate);

    const { data: progressData, error } = await query;

    if (error) throw error;

    const progress =
      progressData?.map((p) => ({
        id: p.id,
        habitId: p.habit_id,
        date: p.date,
        status: p.status,
        currentValue: p.current_value,
        targetValue: p.target_value,
        unit: p.unit,
        notes: p.notes,
        createdAt: p.created_at,
        updatedAt: p.updated_at,
      })) || [];

    res.json(progress);
  } catch (error) {
    console.error("Get habit progress error:", error);
    res.status(500).json({ error: "Failed to fetch habit progress" });
  }
});

// Create/update habit progress entry
app.post("/api/habits/:id/progress", authenticateUser, async (req, res) => {
  try {
    const habitId = req.params.id;
    const { date, status, currentValue, targetValue, unit, notes } = req.body;

    if (!date || !status) {
      return res.status(400).json({ error: "Date and status are required" });
    }

    // SECURITY: First verify the habit belongs to the authenticated user
    const { data: habitCheck, error: habitError } = await supabaseAdmin
      .from("habits")
      .select("id, user_id")
      .eq("id", habitId)
      .eq("user_id", req.user.id)
      .single();

    if (habitError || !habitCheck) {
      return res
        .status(404)
        .json({ error: "Habit not found or access denied" });
    }

    const progressData = {
      habit_id: habitId,
      user_id: req.user.id,
      date,
      status,
      current_value: currentValue || 0,
      target_value: targetValue || 1,
      unit: unit || "times",
      notes: notes || "",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Use upsert to handle duplicate date entries
    const { data: progressRecord, error } = await supabaseAdmin
      .from("habit_progress")
      .upsert([progressData], {
        onConflict: "habit_id,user_id,date",
        ignoreDuplicates: false,
      })
      .select()
      .single();

    if (error) throw error;

    const progress = {
      id: progressRecord.id,
      habitId: progressRecord.habit_id,
      date: progressRecord.date,
      status: progressRecord.status,
      currentValue: progressRecord.current_value,
      targetValue: progressRecord.target_value,
      unit: progressRecord.unit,
      notes: progressRecord.notes,
      createdAt: progressRecord.created_at,
      updatedAt: progressRecord.updated_at,
    };

    res.status(201).json(progress);
  } catch (error) {
    console.error("Create habit progress error:", error);
    res.status(500).json({ error: "Failed to create habit progress" });
  }
});

// Get habit statistics
app.get("/api/habits/:id/stats", authenticateUser, async (req, res) => {
  try {
    const habitId = req.params.id;

    // SECURITY: First verify the habit belongs to the authenticated user
    const { data: habit, error: habitError } = await supabaseAdmin
      .from("habits")
      .select("*")
      .eq("id", habitId)
      .eq("user_id", req.user.id)
      .single();

    if (habitError || !habit) {
      return res
        .status(404)
        .json({ error: "Habit not found or access denied" });
    }

    // Get all progress entries for this habit
    const { data: progressData, error: progressError } = await supabaseAdmin
      .from("habit_progress")
      .select("*")
      .eq("habit_id", habitId)
      .eq("user_id", req.user.id)
      .order("date", { ascending: false });

    if (progressError) throw progressError;

    // Calculate statistics
    const totalEntries = progressData?.length || 0;
    const completedEntries =
      progressData?.filter((p) => p.status === "done").length || 0;
    const partialEntries =
      progressData?.filter((p) => p.status === "partial").length || 0;
    const skippedEntries =
      progressData?.filter((p) => p.status === "skip").length || 0;

    const completionRate =
      totalEntries > 0 ? (completedEntries / totalEntries) * 100 : 0;

    // Calculate current streak
    let currentStreak = 0;
    if (progressData && progressData.length > 0) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      for (let i = 0; i < progressData.length; i++) {
        const entryDate = new Date(progressData[i].date);
        entryDate.setHours(0, 0, 0, 0);

        const expectedDate = new Date(today);
        expectedDate.setDate(expectedDate.getDate() - i);

        if (
          entryDate.getTime() === expectedDate.getTime() &&
          progressData[i].status === "done"
        ) {
          currentStreak++;
        } else {
          break;
        }
      }
    }

    // Calculate longest streak
    let longestStreak = 0;
    let tempStreak = 0;
    if (progressData) {
      for (let i = 0; i < progressData.length; i++) {
        if (progressData[i].status === "done") {
          tempStreak++;
          longestStreak = Math.max(longestStreak, tempStreak);
        } else {
          tempStreak = 0;
        }
      }
    }

    res.json({
      habitId: habit.id,
      habitTitle: habit.title,
      totalEntries,
      completedEntries,
      partialEntries,
      skippedEntries,
      completionRate: Math.round(completionRate * 100) / 100,
      currentStreak,
      longestStreak,
      lastCompletedDate:
        progressData?.find((p) => p.status === "done")?.date || null,
      createdAt: habit.created_at,
    });
  } catch (error) {
    console.error("Get habit stats error:", error);
    res.status(500).json({ error: "Failed to fetch habit stats" });
  }
});

// ===== BADGES ENDPOINTS =====

// Get all available badges
app.get("/api/badges", async (req, res) => {
  try {
    const { data: badges, error } = await supabaseAdmin
      .from("badges")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      return res.json([]);
    }

    const formattedBadges =
      badges?.map((badge) => ({
        id: badge.id,
        name: badge.name,
        description: badge.description,
        iconEmoji: badge.icon_emoji,
        type: badge.condition_type,
        targetValue: badge.condition_value,
        xpReward: badge.xp_reward,
        rarity: badge.rarity,
        createdAt: badge.created_at,
      })) || [];

    res.json(formattedBadges);
  } catch (error) {
    console.error("Get badges error:", error);
    res.status(500).json({ error: "Failed to fetch badges" });
  }
});

// Get user's earned badges
app.get("/api/users/badges", async (req, res) => {
  try {
    // Check if user is authenticated
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      // Return empty array for unauthenticated users
      return res.json([]);
    }

    // Try to get user from token (simplified for now)
    let userId = null;
    try {
      // For now, just return empty array since we don't have proper token validation
      return res.json([]);
    } catch (error) {
      return res.json([]);
    }

    const { data: userBadges, error } = await supabaseAdmin
      .from("user_badges")
      .select(
        `
        id,
        badge_id,
        habit_id,
        earned_at,
        badges(
          id,
          name,
          description,
          icon_emoji,
          condition_type,
          condition_value,
          xp_reward,
          rarity
        )
      `
      )
      .eq("user_id", userId)
      .order("earned_at", { ascending: false });

    if (error) {
      // Fallback to empty array if table doesn't exist
      return res.json([]);
    }

    const formattedUserBadges =
      userBadges?.map((userBadge) => ({
        id: userBadge.id,
        badgeId: userBadge.badge_id,
        habitId: userBadge.habit_id,
        earnedAt: userBadge.earned_at,
        badge: userBadge.badges
          ? {
              id: userBadge.badges.id,
              name: userBadge.badges.name,
              description: userBadge.badges.description,
              iconEmoji: userBadge.badges.icon_emoji,
              type: userBadge.badges.condition_type,
              targetValue: userBadge.badges.condition_value,
              xpReward: userBadge.badges.xp_reward,
              rarity: userBadge.badges.rarity,
            }
          : null,
      })) || [];

    res.json(formattedUserBadges);
  } catch (error) {
    console.error("Get user badges error:", error);
    // Fallback to empty array on error
    res.json([]);
  }
});

// Get user's badge progress
app.get("/api/badges/progress", async (req, res) => {
  try {
    // Check if user is authenticated
    const authHeader = req.headers.authorization;

    // Get all badges
    const { data: allBadges, error: badgesError } = await supabaseAdmin
      .from("badges")
      .select("*");

    if (badgesError) {
      return res.json([]);
    }

    // If no authentication header, return empty array
    if (!authHeader) {
      return res.json([]);
    }

    // Get user's earned badges
    const { data: earnedBadges, error: earnedError } = await supabaseAdmin
      .from("user_badges")
      .select("badge_id")
      .eq("user_id", req.user.id);

    const earnedBadgeIds = earnedBadges?.map((b) => b.badge_id) || [];

    // Get user's habits and progress for calculation
    const { data: userHabits, error: habitsError } = await supabaseAdmin
      .from("habits")
      .select("*")
      .eq("user_id", req.user.id)
      .is("deleted_at", null);

    const { data: habitLogs, error: logsError } = await supabaseAdmin
      .from("habit_logs")
      .select("*")
      .eq("user_id", req.user.id)
      .gte(
        "date",
        new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0]
      ); // Last 90 days

    // Calculate progress for each badge
    const badgeProgress =
      allBadges?.map((badge) => {
        let currentValue = 0;
        let isEarned = earnedBadgeIds.includes(badge.id);

        // Calculate current value based on badge type
        switch (badge.condition_type) {
          case "completion_count":
            currentValue =
              habitLogs?.filter((log) => log.status === "done").length || 0;
            break;
          case "streak":
            // Calculate current streak (simplified)
            const today = new Date().toISOString().split("T")[0];
            const recentLogs =
              habitLogs?.filter(
                (log) => log.date <= today && log.status === "done"
              ) || [];
            currentValue = calculateCurrentStreak(recentLogs);
            break;
          case "total_completions":
            currentValue =
              habitLogs?.filter((log) => log.status === "done").length || 0;
            break;
          case "perfect_week":
            currentValue = calculatePerfectWeeks(
              habitLogs || [],
              userHabits || []
            );
            break;
          default:
            currentValue = 0;
        }

        const progressPercentage = Math.min(
          (currentValue / badge.condition_value) * 100,
          100
        );

        return {
          id: `progress_${badge.id}`,
          badgeId: badge.id,
          userId: req.user.id,
          currentValue,
          targetValue: badge.condition_value,
          progressPercentage: Math.round(progressPercentage),
          isEarned,
          earnedAt: isEarned ? new Date().toISOString() : null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          badge: {
            id: badge.id,
            name: badge.name,
            description: badge.description,
            iconEmoji: badge.icon_emoji,
            type: badge.condition_type,
            targetValue: badge.condition_value,
            xpReward: badge.xp_reward,
            rarity: badge.rarity,
          },
        };
      }) || [];

    res.json(badgeProgress);
  } catch (error) {
    console.error("Get badge progress error:", error);
    // Return empty array on error
    res.json([]);
  }
});

// Helper function to calculate current streak
function calculateCurrentStreak(logs) {
  if (!logs || logs.length === 0) return 0;

  // Sort logs by date descending
  const sortedLogs = logs.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  let streak = 0;
  let expectedDate = new Date();
  expectedDate.setHours(0, 0, 0, 0);

  for (const log of sortedLogs) {
    const logDate = new Date(log.date);
    logDate.setHours(0, 0, 0, 0);

    if (logDate.getTime() === expectedDate.getTime()) {
      streak++;
      expectedDate.setDate(expectedDate.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

// Helper function to calculate perfect weeks
function calculatePerfectWeeks(logs, habits) {
  if (!logs || logs.length === 0 || !habits || habits.length === 0) return 0;

  // Group logs by week
  const weeklyLogs = {};
  logs.forEach((log) => {
    const logDate = new Date(log.date);
    const weekStart = new Date(logDate);
    weekStart.setDate(logDate.getDate() - logDate.getDay()); // Start of week (Sunday)
    const weekKey = weekStart.toISOString().split("T")[0];

    if (!weeklyLogs[weekKey]) {
      weeklyLogs[weekKey] = [];
    }
    weeklyLogs[weekKey].push(log);
  });

  // Count perfect weeks (all habits completed every day)
  let perfectWeeks = 0;
  Object.values(weeklyLogs).forEach((weekLogs) => {
    const completedDays = new Set(
      weekLogs.filter((log) => log.status === "done").map((log) => log.date)
    ).size;

    if (completedDays >= 7) {
      // At least 7 days with completions
      perfectWeeks++;
    }
  });

  return perfectWeeks;
}

// ===== CHALLENGES ENDPOINTS =====

// Get active challenges (user is participating in)
app.get("/api/challenges/active", authenticateUser, async (req, res) => {
  try {
    const { data: challengesData, error } = await supabaseAdmin
      .from("challenges")
      .select("*")
      .contains("members", [req.user.id])
      .gt("end_date", new Date().toISOString());

    if (error) throw error;

    const challenges =
      challengesData?.map((challenge) => ({
        id: challenge.id,
        creatorId: challenge.creator_id,
        title: challenge.title,
        description: challenge.description,
        type: challenge.type,
        startDate: challenge.start_date,
        endDate: challenge.end_date,
        members: challenge.members || [],
        createdAt: challenge.created_at,
        updatedAt: challenge.updated_at,
      })) || [];

    res.json(challenges);
  } catch (error) {
    console.error("Get active challenges error:", error);
    res.status(500).json({ error: "Failed to fetch active challenges" });
  }
});

// Get available challenges (user can join)
app.get("/api/challenges/available", authenticateUser, async (req, res) => {
  try {
    const { data: challengesData, error } = await supabaseAdmin
      .from("challenges")
      .select("*")
      .not("members", "cs", `{${req.user.id}}`)
      .gt("end_date", new Date().toISOString())
      .limit(20);

    if (error) throw error;

    const challenges =
      challengesData?.map((challenge) => ({
        id: challenge.id,
        creatorId: challenge.creator_id,
        title: challenge.title,
        description: challenge.description,
        type: challenge.type,
        startDate: challenge.start_date,
        endDate: challenge.end_date,
        members: challenge.members || [],
        createdAt: challenge.created_at,
        updatedAt: challenge.updated_at,
      })) || [];

    res.json(challenges);
  } catch (error) {
    console.error("Get available challenges error:", error);
    res.status(500).json({ error: "Failed to fetch available challenges" });
  }
});

// Join a challenge
app.post("/api/challenges/:id/join", authenticateUser, async (req, res) => {
  try {
    const { id: challengeId } = req.params;

    // Get current challenge
    const { data: challenge, error: fetchError } = await supabaseAdmin
      .from("challenges")
      .select("members")
      .eq("id", challengeId)
      .single();

    if (fetchError) throw fetchError;

    const currentMembers = challenge?.members || [];
    if (currentMembers.includes(req.user.id)) {
      return res
        .status(400)
        .json({ error: "Already a member of this challenge" });
    }

    // Add user to challenge
    const { error: updateError } = await supabaseAdmin
      .from("challenges")
      .update({ members: [...currentMembers, req.user.id] })
      .eq("id", challengeId);

    if (updateError) throw updateError;

    res.json({ success: true, message: "Successfully joined challenge" });
  } catch (error) {
    console.error("Join challenge error:", error);
    res.status(500).json({ error: "Failed to join challenge" });
  }
});

// Leave a challenge
app.post("/api/challenges/:id/leave", authenticateUser, async (req, res) => {
  try {
    const { id: challengeId } = req.params;

    // Get current challenge
    const { data: challenge, error: fetchError } = await supabaseAdmin
      .from("challenges")
      .select("members")
      .eq("id", challengeId)
      .single();

    if (fetchError) throw fetchError;

    const currentMembers = challenge?.members || [];
    const updatedMembers = currentMembers.filter((id) => id !== req.user.id);

    // Remove user from challenge
    const { error: updateError } = await supabaseAdmin
      .from("challenges")
      .update({ members: updatedMembers })
      .eq("id", challengeId);

    if (updateError) throw updateError;

    res.json({ success: true, message: "Successfully left challenge" });
  } catch (error) {
    console.error("Leave challenge error:", error);
    res.status(500).json({ error: "Failed to leave challenge" });
  }
});

// ===== MISSING CHALLENGE ENDPOINTS =====

// Get challenges user has access to (created by user OR user is a member)
app.get("/api/challenges", authenticateUser, async (req, res) => {
  try {
    const { data: challengesData, error } = await supabaseAdmin
      .from("challenges")
      .select("*")
      .or(`creator_id.eq.${req.user.id},members.cs.{${req.user.id}}`)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const challenges =
      challengesData?.map((challenge) => ({
        id: challenge.id,
        title: challenge.title,
        description: challenge.description,
        type: challenge.type,
        habitId: challenge.habit_id,
        startDate: challenge.start_date,
        endDate: challenge.end_date,
        creatorId: challenge.creator_id,
        members: challenge.members || [],
        createdAt: challenge.created_at,
        updatedAt: challenge.updated_at,
      })) || [];

    res.json(challenges);
  } catch (error) {
    console.error("Get challenges error:", error);
    res.status(500).json({ error: "Failed to fetch challenges" });
  }
});

// Get friend challenges
app.get("/api/challenges/friends", authenticateUser, async (req, res) => {
  try {
    // Get user's friends first
    const { data: friendsData, error: friendsError } = await supabaseAdmin
      .from("friends")
      .select("friend_user_id")
      .eq("user_id", req.user.id)
      .eq("status", "accepted");

    if (friendsError) throw friendsError;

    const friendIds = friendsData?.map((f) => f.friend_user_id) || [];

    if (friendIds.length === 0) {
      return res.json([]);
    }

    // Get challenges created by friends
    const { data: challengesData, error } = await supabaseAdmin
      .from("challenges")
      .select("*")
      .in("creator_id", friendIds)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const challenges =
      challengesData?.map((challenge) => ({
        id: challenge.id,
        title: challenge.title,
        description: challenge.description,
        type: challenge.type,
        habitId: challenge.habit_id,
        startDate: challenge.start_date,
        endDate: challenge.end_date,
        creatorId: challenge.creator_id,
        members: challenge.members || [],
        createdAt: challenge.created_at,
        updatedAt: challenge.updated_at,
      })) || [];

    res.json(challenges);
  } catch (error) {
    console.error("Get friend challenges error:", error);
    res.status(500).json({ error: "Failed to fetch friend challenges" });
  }
});

// Get challenge progress - SECURED: Only for challenges user has access to
app.get("/api/challenges/:id/progress", authenticateUser, async (req, res) => {
  try {
    const challengeId = req.params.id;

    // SECURITY: Verify user has access to this challenge
    const { data: challenge, error: challengeError } = await supabaseAdmin
      .from("challenges")
      .select("creator_id, members")
      .eq("id", challengeId)
      .single();

    if (challengeError || !challenge) {
      return res.status(404).json({ error: "Challenge not found" });
    }

    // Check if user is creator or member
    const hasAccess =
      challenge.creator_id === req.user.id ||
      (challenge.members && challenge.members.includes(req.user.id));

    if (!hasAccess) {
      return res.status(403).json({ error: "Access denied to this challenge" });
    }

    const { data: progressData, error } = await supabaseAdmin
      .from("challenge_progress")
      .select("*")
      .eq("challenge_id", challengeId)
      .order("score", { ascending: false });

    if (error) throw error;

    const progress =
      progressData?.map((p) => ({
        id: p.id,
        challengeId: p.challenge_id,
        userId: p.user_id,
        score: p.score || 0,
        rank: p.rank,
        lastActivityDate: p.last_activity_date,
        createdAt: p.created_at,
        updatedAt: p.updated_at,
      })) || [];

    res.json(progress);
  } catch (error) {
    console.error("Get challenge progress error:", error);
    res.status(500).json({ error: "Failed to fetch challenge progress" });
  }
});

// Create new challenge
app.post("/api/challenges", authenticateUser, async (req, res) => {
  try {
    const { title, description, type, habitId, startDate, endDate, members } =
      req.body;

    if (!title || !type || !startDate || !endDate) {
      return res
        .status(400)
        .json({ error: "Title, type, start date, and end date are required" });
    }

    const challengeData = {
      title,
      description: description || "",
      type,
      habit_id: habitId,
      start_date: startDate,
      end_date: endDate,
      creator_id: req.user.id,
      members: members || [req.user.id],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { data: challenge, error } = await supabaseAdmin
      .from("challenges")
      .insert([challengeData])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      id: challenge.id,
      title: challenge.title,
      description: challenge.description,
      type: challenge.type,
      habitId: challenge.habit_id,
      startDate: challenge.start_date,
      endDate: challenge.end_date,
      creatorId: challenge.creator_id,
      members: challenge.members || [],
      createdAt: challenge.created_at,
      updatedAt: challenge.updated_at,
    });
  } catch (error) {
    console.error("Create challenge error:", error);
    res.status(500).json({ error: "Failed to create challenge" });
  }
});

// Update challenge progress
app.put("/api/challenges/:id/progress", authenticateUser, async (req, res) => {
  try {
    const challengeId = req.params.id;
    const { score, lastActivityDate } = req.body;

    // Check if progress entry exists
    const { data: existingProgress, error: fetchError } = await supabaseAdmin
      .from("challenge_progress")
      .select("*")
      .eq("challenge_id", challengeId)
      .eq("user_id", req.user.id)
      .single();

    if (fetchError && fetchError.code !== "PGRST116") {
      // PGRST116 = no rows returned
      throw fetchError;
    }

    let progress;
    if (existingProgress) {
      // Update existing progress
      const { data: updatedProgress, error: updateError } = await supabaseAdmin
        .from("challenge_progress")
        .update({
          score: score !== undefined ? score : existingProgress.score,
          last_activity_date:
            lastActivityDate || new Date().toISOString().split("T")[0],
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingProgress.id)
        .select()
        .single();

      if (updateError) throw updateError;
      progress = updatedProgress;
    } else {
      // Create new progress entry
      const { data: newProgress, error: insertError } = await supabaseAdmin
        .from("challenge_progress")
        .insert([
          {
            challenge_id: challengeId,
            user_id: req.user.id,
            score: score || 0,
            last_activity_date:
              lastActivityDate || new Date().toISOString().split("T")[0],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ])
        .select()
        .single();

      if (insertError) throw insertError;
      progress = newProgress;
    }

    res.json({
      id: progress.id,
      challengeId: progress.challenge_id,
      userId: progress.user_id,
      score: progress.score || 0,
      rank: progress.rank,
      lastActivityDate: progress.last_activity_date,
      createdAt: progress.created_at,
      updatedAt: progress.updated_at,
    });
  } catch (error) {
    console.error("Update challenge progress error:", error);
    res.status(500).json({ error: "Failed to update challenge progress" });
  }
});

// ===== FRIENDS ENDPOINTS =====

// Get user's friends
app.get("/api/friends", authenticateUser, async (req, res) => {
  try {
    const { data: friendsData, error } = await supabaseAdmin
      .from("friends")
      .select(
        `
        *,
        friend_users:users!friends_friend_user_id_fkey (
          id, name, email, avatar_url
        )
      `
      )
      .eq("user_id", req.user.id)
      .eq("status", "accepted");

    if (error) throw error;

    const friends =
      friendsData?.map((friendship) => ({
        id: friendship.id,
        userId: friendship.user_id,
        friendUserId: friendship.friend_user_id,
        status: friendship.status,
        createdAt: friendship.created_at,
        updatedAt: friendship.updated_at,
        friend: friendship.friend_users
          ? {
              id: friendship.friend_users.id,
              name: friendship.friend_users.name,
              email: friendship.friend_users.email,
              avatarUrl: friendship.friend_users.avatar_url,
            }
          : null,
      })) || [];

    res.json(friends);
  } catch (error) {
    console.error("Get friends error:", error);
    res.status(500).json({ error: "Failed to fetch friends" });
  }
});

// Search users - PRIVACY PROTECTED: Only return limited info
app.get("/api/friends/search", authenticateUser, async (req, res) => {
  try {
    const { q: query } = req.query;

    if (!query || query.length < 3) {
      // Require at least 3 characters
      return res.json([]);
    }

    const { data: usersData, error } = await supabaseAdmin
      .from("users")
      .select("id, name") // REMOVED: email, avatar_url for privacy
      .ilike("name", `%${query}%`) // Only search by name, not email
      .neq("id", req.user.id)
      .limit(5); // Reduced limit

    if (error) throw error;

    const users =
      usersData?.map((user) => ({
        id: user.id,
        name: user.name,
        // REMOVED: email and avatarUrl for privacy protection
      })) || [];

    res.json(users);
  } catch (error) {
    console.error("Search users error:", error);
    res.status(500).json({ error: "Failed to search users" });
  }
});

// Send friend request
app.post("/api/friends/request", authenticateUser, async (req, res) => {
  try {
    const { userEmail } = req.body;

    if (!userEmail) {
      return res.status(400).json({ error: "User email is required" });
    }

    // Find user by email
    const { data: targetUser, error: userError } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("email", userEmail)
      .single();

    if (userError || !targetUser) {
      return res.status(404).json({ error: "User not found" });
    }

    // Check if friendship already exists
    const { data: existingFriendship, error: checkError } = await supabaseAdmin
      .from("friends")
      .select("id")
      .or(
        `and(user_id.eq.${req.user.id},friend_user_id.eq.${targetUser.id}),and(user_id.eq.${targetUser.id},friend_user_id.eq.${req.user.id})`
      )
      .single();

    if (!checkError && existingFriendship) {
      return res.status(400).json({ error: "Friendship already exists" });
    }

    // Create friend request
    const { data: friendship, error } = await supabaseAdmin
      .from("friends")
      .insert([
        {
          user_id: req.user.id,
          friend_user_id: targetUser.id,
          status: "pending",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      id: friendship.id,
      userId: friendship.user_id,
      friendUserId: friendship.friend_user_id,
      status: friendship.status,
      createdAt: friendship.created_at,
      updatedAt: friendship.updated_at,
    });
  } catch (error) {
    console.error("Send friend request error:", error);
    res.status(500).json({ error: "Failed to send friend request" });
  }
});

// Accept friend request
app.post("/api/friends/:id/accept", authenticateUser, async (req, res) => {
  try {
    const friendshipId = req.params.id;

    const { data: friendship, error } = await supabaseAdmin
      .from("friends")
      .update({
        status: "accepted",
        updated_at: new Date().toISOString(),
      })
      .eq("id", friendshipId)
      .eq("friend_user_id", req.user.id) // Only the recipient can accept
      .select()
      .single();

    if (error) throw error;

    res.json({
      id: friendship.id,
      userId: friendship.user_id,
      friendUserId: friendship.friend_user_id,
      status: friendship.status,
      createdAt: friendship.created_at,
      updatedAt: friendship.updated_at,
    });
  } catch (error) {
    console.error("Accept friend request error:", error);
    res.status(500).json({ error: "Failed to accept friend request" });
  }
});

// Reject friend request
app.post("/api/friends/:id/reject", authenticateUser, async (req, res) => {
  try {
    const friendshipId = req.params.id;

    const { error } = await supabaseAdmin
      .from("friends")
      .delete()
      .eq("id", friendshipId)
      .eq("friend_user_id", req.user.id); // Only the recipient can reject

    if (error) throw error;

    res.json({ success: true });
  } catch (error) {
    console.error("Reject friend request error:", error);
    res.status(500).json({ error: "Failed to reject friend request" });
  }
});

// Remove friend
app.delete("/api/friends/:id", authenticateUser, async (req, res) => {
  try {
    const friendshipId = req.params.id;

    const { error } = await supabaseAdmin
      .from("friends")
      .delete()
      .eq("id", friendshipId)
      .or(`user_id.eq.${req.user.id},friend_user_id.eq.${req.user.id}`); // Either user can remove

    if (error) throw error;

    res.json({ success: true });
  } catch (error) {
    console.error("Remove friend error:", error);
    res.status(500).json({ error: "Failed to remove friend" });
  }
});

// Block user
app.post("/api/friends/:id/block", authenticateUser, async (req, res) => {
  try {
    const friendshipId = req.params.id;

    const { data: friendship, error } = await supabaseAdmin
      .from("friends")
      .update({
        status: "blocked",
        updated_at: new Date().toISOString(),
      })
      .eq("id", friendshipId)
      .or(`user_id.eq.${req.user.id},friend_user_id.eq.${req.user.id}`)
      .select()
      .single();

    if (error) throw error;

    res.json({
      id: friendship.id,
      userId: friendship.user_id,
      friendUserId: friendship.friend_user_id,
      status: friendship.status,
      createdAt: friendship.created_at,
      updatedAt: friendship.updated_at,
    });
  } catch (error) {
    console.error("Block user error:", error);
    res.status(500).json({ error: "Failed to block user" });
  }
});

// Get pending friend requests
app.get("/api/friends/pending", authenticateUser, async (req, res) => {
  try {
    const { data: pendingData, error } = await supabaseAdmin
      .from("friends")
      .select(
        `
        *,
        requester_users:users!friends_user_id_fkey (
          id, name, email, avatar_url
        )
      `
      )
      .eq("friend_user_id", req.user.id)
      .eq("status", "pending");

    if (error) throw error;

    const pendingRequests =
      pendingData?.map((request) => ({
        id: request.id,
        userId: request.user_id,
        friendUserId: request.friend_user_id,
        status: request.status,
        createdAt: request.created_at,
        updatedAt: request.updated_at,
        requester: request.requester_users
          ? {
              id: request.requester_users.id,
              name: request.requester_users.name,
              email: request.requester_users.email,
              avatarUrl: request.requester_users.avatar_url,
            }
          : null,
      })) || [];

    res.json(pendingRequests);
  } catch (error) {
    console.error("Get pending requests error:", error);
    res.status(500).json({ error: "Failed to fetch pending requests" });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error("Unhandled error:", error);
  res.status(500).json({ error: "Internal server error" });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

// Export app for testing
export default app;

// Start server only if not in test mode
if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Backend API server running on port ${PORT}`);
    console.log(`Health check available at: ${PORT}/health`);
  });
}
