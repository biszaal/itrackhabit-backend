const request = require("supertest");
const { createTestApp } = require("./test_helper");
const { supabaseAdmin } = require("../config/supabase");

// Create test app
const app = createTestApp();

describe("Habits Endpoints", () => {
  let authToken;
  let testUser = {
    email: "habittest@example.com",
    password: "testpass123",
    name: "Habit Test User",
  };

  beforeEach(async () => {
    // Register and login user
    const registerResponse = await request(app)
      .post("/api/auth/register")
      .send(testUser);

    authToken = registerResponse.body.token;
  });

  afterEach(async () => {
    // Clean up test data - try to find user by email first
    try {
      const { data: users } = await supabaseAdmin.auth.admin.listUsers();
      const existingUser = users.users.find(
        (user) => user.email === testUser.email
      );
      if (existingUser) {
        await supabaseAdmin.auth.admin.deleteUser(existingUser.id);
      }
    } catch (error) {
      // User might not exist, that's fine
    }
  });

  describe("GET /api/habits", () => {
    it("should return empty array for new user", async () => {
      const response = await request(app)
        .get("/api/habits")
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(0);
    });

    it("should return 401 without authentication", async () => {
      const response = await request(app).get("/api/habits").expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("POST /api/habits", () => {
    const habitData = {
      title: "Test Habit",
      description: "A test habit for testing",
      frequency: "daily",
      category: "Health",
      targetValue: 30,
      unit: "minutes",
      isTimeBased: true,
    };

    it("should create a new habit successfully", async () => {
      const response = await request(app)
        .post("/api/habits")
        .set("Authorization", `Bearer ${authToken}`)
        .send(habitData)
        .expect(201);

      expect(response.body).toHaveProperty("id");
      expect(response.body.title).toBe(habitData.title);
      expect(response.body.description).toBe(habitData.description);
      expect(response.body.frequency).toBe(habitData.frequency);
    });

    it("should return 400 for missing required fields", async () => {
      const response = await request(app)
        .post("/api/habits")
        .set("Authorization", `Bearer ${authToken}`)
        .send({ title: "Incomplete Habit" })
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });

    it("should return 401 without authentication", async () => {
      const response = await request(app)
        .post("/api/habits")
        .send(habitData)
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("PUT /api/habits/:id", () => {
    let habitId;

    beforeEach(async () => {
      // Create a habit first
      const createResponse = await request(app)
        .post("/api/habits")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          title: "Original Habit",
          description: "Original description",
          frequency: "daily",
          category: "Health",
          targetValue: 30,
          unit: "minutes",
          isTimeBased: true,
        });

      habitId = createResponse.body.id;
    });

    it("should update habit successfully", async () => {
      const updateData = {
        title: "Updated Habit",
        description: "Updated description",
        targetValue: 45,
      };

      const response = await request(app)
        .put(`/api/habits/${habitId}`)
        .set("Authorization", `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.title).toBe(updateData.title);
      expect(response.body.description).toBe(updateData.description);
      expect(response.body.targetValue).toBe(updateData.targetValue);
    });

    it("should return 404 for non-existent habit", async () => {
      const fakeId = "00000000-0000-0000-0000-000000000000";

      const response = await request(app)
        .put(`/api/habits/${fakeId}`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({ title: "Updated Title" })
        .expect(404);

      expect(response.body).toHaveProperty("error");
    });

    it("should return 401 without authentication", async () => {
      const response = await request(app)
        .put(`/api/habits/${habitId}`)
        .send({ title: "Updated Title" })
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("DELETE /api/habits/:id", () => {
    let habitId;

    beforeEach(async () => {
      // Create a habit first
      const createResponse = await request(app)
        .post("/api/habits")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          title: "Habit to Delete",
          description: "This habit will be deleted",
          frequency: "daily",
          category: "Health",
          targetValue: 30,
          unit: "minutes",
          isTimeBased: true,
        });

      habitId = createResponse.body.id;
    });

    it("should delete habit successfully", async () => {
      const response = await request(app)
        .delete(`/api/habits/${habitId}`)
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("message");
    });

    it("should return 404 for non-existent habit", async () => {
      const fakeId = "00000000-0000-0000-0000-000000000000";

      const response = await request(app)
        .delete(`/api/habits/${fakeId}`)
        .set("Authorization", `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toHaveProperty("error");
    });

    it("should return 401 without authentication", async () => {
      const response = await request(app)
        .delete(`/api/habits/${habitId}`)
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("POST /api/habits/:id/progress", () => {
    let habitId;

    beforeEach(async () => {
      // Create a habit first
      const createResponse = await request(app)
        .post("/api/habits")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          title: "Progress Test Habit",
          description: "Testing progress tracking",
          frequency: "daily",
          category: "Health",
          targetValue: 30,
          unit: "minutes",
          isTimeBased: true,
        });

      habitId = createResponse.body.id;
    });

    it("should create habit progress successfully", async () => {
      const progressData = {
        date: "2024-01-01",
        status: "done",
        currentValue: 30,
        targetValue: 30,
        unit: "minutes",
        notes: "Completed successfully",
      };

      const response = await request(app)
        .post(`/api/habits/${habitId}/progress`)
        .set("Authorization", `Bearer ${authToken}`)
        .send(progressData)
        .expect(201);

      expect(response.body).toHaveProperty("id");
      expect(response.body.habitId).toBe(habitId);
      expect(response.body.status).toBe(progressData.status);
      expect(response.body.date).toBe(progressData.date);
    });

    it("should return 400 for missing required fields", async () => {
      const response = await request(app)
        .post(`/api/habits/${habitId}/progress`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({ date: "2024-01-01" })
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });

    it("should return 401 without authentication", async () => {
      const response = await request(app)
        .post(`/api/habits/${habitId}/progress`)
        .send({
          date: "2024-01-01",
          status: "done",
        })
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("GET /api/habits/:id/progress", () => {
    let habitId;

    beforeEach(async () => {
      // Create a habit and add progress
      const createResponse = await request(app)
        .post("/api/habits")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          title: "Progress Test Habit",
          description: "Testing progress retrieval",
          frequency: "daily",
          category: "Health",
          targetValue: 30,
          unit: "minutes",
          isTimeBased: true,
        });

      habitId = createResponse.body.id;

      // Add some progress entries
      await request(app)
        .post(`/api/habits/${habitId}/progress`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          date: "2024-01-01",
          status: "done",
          currentValue: 30,
          targetValue: 30,
          unit: "minutes",
        });
    });

    it("should return habit progress", async () => {
      const response = await request(app)
        .get(`/api/habits/${habitId}/progress`)
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty("habitId", habitId);
    });

    it("should filter progress by date range", async () => {
      const response = await request(app)
        .get(
          `/api/habits/${habitId}/progress?startDate=2024-01-01&endDate=2024-01-31`
        )
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it("should return 401 without authentication", async () => {
      const response = await request(app)
        .get(`/api/habits/${habitId}/progress`)
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("GET /api/habits/:id/stats", () => {
    let habitId;

    beforeEach(async () => {
      // Create a habit and add progress
      const createResponse = await request(app)
        .post("/api/habits")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          title: "Stats Test Habit",
          description: "Testing statistics",
          frequency: "daily",
          category: "Health",
          targetValue: 30,
          unit: "minutes",
          isTimeBased: true,
        });

      habitId = createResponse.body.id;

      // Add multiple progress entries
      const dates = ["2024-01-01", "2024-01-02", "2024-01-03"];
      for (const date of dates) {
        await request(app)
          .post(`/api/habits/${habitId}/progress`)
          .set("Authorization", `Bearer ${authToken}`)
          .send({
            date,
            status: "done",
            currentValue: 30,
            targetValue: 30,
            unit: "minutes",
          });
      }
    });

    it("should return habit statistics", async () => {
      const response = await request(app)
        .get(`/api/habits/${habitId}/stats`)
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("habitId", habitId);
      expect(response.body).toHaveProperty("totalEntries");
      expect(response.body).toHaveProperty("completedEntries");
      expect(response.body).toHaveProperty("completionRate");
      expect(response.body).toHaveProperty("currentStreak");
      expect(response.body).toHaveProperty("longestStreak");
    });

    it("should return 401 without authentication", async () => {
      const response = await request(app)
        .get(`/api/habits/${habitId}/stats`)
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });
});
