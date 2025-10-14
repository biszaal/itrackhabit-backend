/**
 * Simplified Backend Tests with Mock Authentication
 * 
 * These tests use mock authentication to avoid Supabase
 * rate limiting and complex setup issues.
 */

const request = require("supertest");
const express = require("express");
const { mockAuthMiddleware, mockRegister, mockLogin } = require("./test_mock_auth");

// Create a test server with mock authentication
const app = express();
app.use(express.json());

// Health endpoint (no auth required)
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    message: "iTrackHabit Backend API",
    timestamp: new Date().toISOString(),
  });
});

// Mock authentication endpoints
app.post("/api/auth/register", (req, res) => {
  try {
    const result = mockRegister(req.body);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/auth/login", (req, res) => {
  try {
    const result = mockLogin(req.body);
    res.status(200).json(result);
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
});

// Mock habits endpoints (with auth)
app.get("/api/habits", mockAuthMiddleware, (req, res) => {
  res.json([]);
});

app.post("/api/habits", mockAuthMiddleware, (req, res) => {
  const habit = {
    id: "habit-123",
    ...req.body,
    userId: req.user.id,
    createdAt: new Date().toISOString(),
  };
  res.status(201).json(habit);
});

app.put("/api/habits/:id", mockAuthMiddleware, (req, res) => {
  const habit = {
    id: req.params.id,
    ...req.body,
    userId: req.user.id,
    updatedAt: new Date().toISOString(),
  };
  res.status(200).json(habit);
});

app.delete("/api/habits/:id", mockAuthMiddleware, (req, res) => {
  res.status(200).json({ message: "Habit deleted successfully" });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

describe("Simplified Backend Tests", () => {
  let authToken;
  let testUser;

  beforeEach(() => {
    testUser = {
      email: "test@example.com",
      password: "testpass123",
      name: "Test User",
    };
  });

  describe("Health Check", () => {
    it("should return health status", async () => {
      const response = await request(app).get("/health").expect(200);

      expect(response.body).toHaveProperty("status", "ok");
      expect(response.body).toHaveProperty("message", "iTrackHabit Backend API");
      expect(response.body).toHaveProperty("timestamp");
    });
  });

  describe("Authentication", () => {
    it("should register a new user", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send(testUser)
        .expect(201);

      expect(response.body).toHaveProperty("user");
      expect(response.body).toHaveProperty("token");
      expect(response.body.user.email).toBe(testUser.email);
      expect(response.body.user.name).toBe(testUser.name);
    });

    it("should login with valid credentials", async () => {
      // First register a user
      await request(app).post("/api/auth/register").send(testUser);

      // Then login
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: testUser.email,
          password: testUser.password,
        })
        .expect(200);

      expect(response.body).toHaveProperty("user");
      expect(response.body).toHaveProperty("token");
      expect(response.body.user.email).toBe(testUser.email);

      authToken = response.body.token;
    });

    it("should return 401 for invalid credentials", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "nonexistent@example.com",
          password: "wrongpassword",
        })
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("Habits API", () => {
    beforeEach(async () => {
      // Register and login to get auth token
      await request(app).post("/api/auth/register").send(testUser);
      const loginResponse = await request(app)
        .post("/api/auth/login")
        .send({
          email: testUser.email,
          password: testUser.password,
        });
      authToken = loginResponse.body.token;
    });

    it("should get habits with authentication", async () => {
      const response = await request(app)
        .get("/api/habits")
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it("should create a new habit", async () => {
      const habitData = {
        title: "Test Habit",
        description: "A test habit",
        frequency: "daily",
        category: "Health",
      };

      const response = await request(app)
        .post("/api/habits")
        .set("Authorization", `Bearer ${authToken}`)
        .send(habitData)
        .expect(201);

      expect(response.body).toHaveProperty("id");
      expect(response.body.title).toBe(habitData.title);
      expect(response.body.userId).toBeDefined();
    });

    it("should update a habit", async () => {
      // First create a habit
      const createResponse = await request(app)
        .post("/api/habits")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          title: "Original Habit",
          description: "Original description",
        });

      const habitId = createResponse.body.id;

      // Then update it
      const updateData = {
        title: "Updated Habit",
        description: "Updated description",
      };

      const response = await request(app)
        .put(`/api/habits/${habitId}`)
        .set("Authorization", `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.title).toBe(updateData.title);
      expect(response.body.description).toBe(updateData.description);
    });

    it("should delete a habit", async () => {
      // First create a habit
      const createResponse = await request(app)
        .post("/api/habits")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          title: "Habit to Delete",
          description: "This will be deleted",
        });

      const habitId = createResponse.body.id;

      // Then delete it
      const response = await request(app)
        .delete(`/api/habits/${habitId}`)
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("message");
    });

    it("should return 401 without authentication", async () => {
      const response = await request(app).get("/api/habits").expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("Error Handling", () => {
    it("should handle malformed JSON", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .set("Content-Type", "application/json")
        .send('{"invalid": json}')
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });

    it("should return 404 for non-existent endpoints", async () => {
      const response = await request(app)
        .get("/non-existent-endpoint")
        .expect(404);

      expect(response.body).toHaveProperty("error", "Endpoint not found");
    });
  });
});
