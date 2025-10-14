const request = require("supertest");
const { createTestApp } = require("./test_helper");
const { supabaseAdmin } = require("../config/supabase");

// Create test app
const app = createTestApp();

describe("Challenges Endpoints", () => {
  let authToken1, authToken2, authToken3;
  let user1, user2, user3;
  let habitId;

  beforeAll(async () => {
    // Create three test users
    const users = [
      {
        email: "challengeuser1@example.com",
        password: "testpass123",
        name: "Challenge User 1",
      },
      {
        email: "challengeuser2@example.com",
        password: "testpass123",
        name: "Challenge User 2",
      },
      {
        email: "challengeuser3@example.com",
        password: "testpass123",
        name: "Challenge User 3",
      },
    ];

    const responses = await Promise.all(
      users.map((userData) =>
        request(app).post("/api/auth/register").send(userData)
      )
    );

    authToken1 = responses[0].body.token;
    authToken2 = responses[1].body.token;
    authToken3 = responses[2].body.token;
    user1 = responses[0].body.user;
    user2 = responses[1].body.user;
    user3 = responses[2].body.user;

    // Create a habit for user1 to use in challenges
    const habitResponse = await request(app)
      .post("/api/habits")
      .set("Authorization", `Bearer ${authToken1}`)
      .send({
        title: "Test Challenge Habit",
        description: "A habit for testing challenges",
        frequency: "daily",
        category: "Health",
        targetValue: 30,
        unit: "minutes",
        isTimeBased: true,
      });

    habitId = habitResponse.body.id;
  });

  afterAll(async () => {
    // Clean up test users - find by email and delete by ID
    try {
      const { data: users } = await supabaseAdmin.auth.admin.listUsers();
      const user1 = users.users.find(
        (user) => user.email === "challengeuser1@example.com"
      );
      const user2 = users.users.find(
        (user) => user.email === "challengeuser2@example.com"
      );
      const user3 = users.users.find(
        (user) => user.email === "challengeuser3@example.com"
      );

      if (user1) await supabaseAdmin.auth.admin.deleteUser(user1.id);
      if (user2) await supabaseAdmin.auth.admin.deleteUser(user2.id);
      if (user3) await supabaseAdmin.auth.admin.deleteUser(user3.id);
    } catch (error) {
      // Users might not exist, that's fine
    }
  });

  describe("POST /api/challenges", () => {
    it("should create a new challenge successfully", async () => {
      const challengeData = {
        title: "30-Day Fitness Challenge",
        description: "Complete 30 minutes of exercise daily for 30 days",
        type: "streak",
        habitId: habitId,
        startDate: "2024-01-01",
        endDate: "2024-01-31",
        members: [user1.id, user2.id],
      };

      const response = await request(app)
        .post("/api/challenges")
        .set("Authorization", `Bearer ${authToken1}`)
        .send(challengeData)
        .expect(201);

      expect(response.body).toHaveProperty("id");
      expect(response.body.title).toBe(challengeData.title);
      expect(response.body.description).toBe(challengeData.description);
      expect(response.body.type).toBe(challengeData.type);
      expect(response.body.creatorId).toBe(user1.id);
      expect(response.body.members).toContain(user1.id);
      expect(response.body.members).toContain(user2.id);
    });

    it("should return 400 for missing required fields", async () => {
      const response = await request(app)
        .post("/api/challenges")
        .set("Authorization", `Bearer ${authToken1}`)
        .send({
          title: "Incomplete Challenge",
        })
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });

    it("should return 401 without authentication", async () => {
      const response = await request(app)
        .post("/api/challenges")
        .send({
          title: "Test Challenge",
          type: "streak",
          startDate: "2024-01-01",
          endDate: "2024-01-31",
        })
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("GET /api/challenges", () => {
    it("should return user's challenges", async () => {
      const response = await request(app)
        .get("/api/challenges")
        .set("Authorization", `Bearer ${authToken1}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty("id");
      expect(response.body[0]).toHaveProperty("title");
      expect(response.body[0]).toHaveProperty("creatorId");
    });

    it("should return 401 without authentication", async () => {
      const response = await request(app).get("/api/challenges").expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("GET /api/challenges/active", () => {
    it("should return active challenges user is participating in", async () => {
      const response = await request(app)
        .get("/api/challenges/active")
        .set("Authorization", `Bearer ${authToken1}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it("should return 401 without authentication", async () => {
      const response = await request(app)
        .get("/api/challenges/active")
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("GET /api/challenges/available", () => {
    it("should return available challenges user can join", async () => {
      const response = await request(app)
        .get("/api/challenges/available")
        .set("Authorization", `Bearer ${authToken3}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it("should return 401 without authentication", async () => {
      const response = await request(app)
        .get("/api/challenges/available")
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("POST /api/challenges/:id/join", () => {
    let challengeId;

    beforeEach(async () => {
      // Get a challenge ID from available challenges
      const availableResponse = await request(app)
        .get("/api/challenges/available")
        .set("Authorization", `Bearer ${authToken3}`)
        .expect(200);

      if (availableResponse.body.length > 0) {
        challengeId = availableResponse.body[0].id;
      }
    });

    it("should join challenge successfully", async () => {
      if (!challengeId) {
        console.log("No available challenge to join");
        return;
      }

      const response = await request(app)
        .post(`/api/challenges/${challengeId}/join`)
        .set("Authorization", `Bearer ${authToken3}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body).toHaveProperty("message");
    });

    it("should return 400 if already a member", async () => {
      if (!challengeId) {
        console.log("No challenge ID available");
        return;
      }

      // Try to join the same challenge again
      const response = await request(app)
        .post(`/api/challenges/${challengeId}/join`)
        .set("Authorization", `Bearer ${authToken3}`)
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });

    it("should return 401 without authentication", async () => {
      if (!challengeId) {
        console.log("No challenge ID available");
        return;
      }

      const response = await request(app)
        .post(`/api/challenges/${challengeId}/join`)
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("POST /api/challenges/:id/leave", () => {
    let challengeId;

    beforeEach(async () => {
      // Get a challenge ID from active challenges
      const activeResponse = await request(app)
        .get("/api/challenges/active")
        .set("Authorization", `Bearer ${authToken3}`)
        .expect(200);

      if (activeResponse.body.length > 0) {
        challengeId = activeResponse.body[0].id;
      }
    });

    it("should leave challenge successfully", async () => {
      if (!challengeId) {
        console.log("No active challenge to leave");
        return;
      }

      const response = await request(app)
        .post(`/api/challenges/${challengeId}/leave`)
        .set("Authorization", `Bearer ${authToken3}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body).toHaveProperty("message");
    });

    it("should return 401 without authentication", async () => {
      if (!challengeId) {
        console.log("No challenge ID available");
        return;
      }

      const response = await request(app)
        .post(`/api/challenges/${challengeId}/leave`)
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("GET /api/challenges/:id/progress", () => {
    let challengeId;

    beforeEach(async () => {
      // Get a challenge ID from user's challenges
      const challengesResponse = await request(app)
        .get("/api/challenges")
        .set("Authorization", `Bearer ${authToken1}`)
        .expect(200);

      if (challengesResponse.body.length > 0) {
        challengeId = challengesResponse.body[0].id;
      }
    });

    it("should return challenge progress", async () => {
      if (!challengeId) {
        console.log("No challenge ID available");
        return;
      }

      const response = await request(app)
        .get(`/api/challenges/${challengeId}/progress`)
        .set("Authorization", `Bearer ${authToken1}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it("should return 404 for non-existent challenge", async () => {
      const fakeId = "00000000-0000-0000-0000-000000000000";

      const response = await request(app)
        .get(`/api/challenges/${fakeId}/progress`)
        .set("Authorization", `Bearer ${authToken1}`)
        .expect(404);

      expect(response.body).toHaveProperty("error");
    });

    it("should return 403 for challenge user has no access to", async () => {
      if (!challengeId) {
        console.log("No challenge ID available");
        return;
      }

      const response = await request(app)
        .get(`/api/challenges/${challengeId}/progress`)
        .set("Authorization", `Bearer ${authToken3}`)
        .expect(403);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("PUT /api/challenges/:id/progress", () => {
    let challengeId;

    beforeEach(async () => {
      // Get a challenge ID from user's challenges
      const challengesResponse = await request(app)
        .get("/api/challenges")
        .set("Authorization", `Bearer ${authToken1}`)
        .expect(200);

      if (challengesResponse.body.length > 0) {
        challengeId = challengesResponse.body[0].id;
      }
    });

    it("should update challenge progress", async () => {
      if (!challengeId) {
        console.log("No challenge ID available");
        return;
      }

      const progressData = {
        score: 100,
        lastActivityDate: "2024-01-15",
      };

      const response = await request(app)
        .put(`/api/challenges/${challengeId}/progress`)
        .set("Authorization", `Bearer ${authToken1}`)
        .send(progressData)
        .expect(200);

      expect(response.body).toHaveProperty("id");
      expect(response.body).toHaveProperty("challengeId", challengeId);
      expect(response.body).toHaveProperty("userId", user1.id);
      expect(response.body).toHaveProperty("score", 100);
    });

    it("should create new progress entry if none exists", async () => {
      if (!challengeId) {
        console.log("No challenge ID available");
        return;
      }

      const progressData = {
        score: 50,
        lastActivityDate: "2024-01-16",
      };

      const response = await request(app)
        .put(`/api/challenges/${challengeId}/progress`)
        .set("Authorization", `Bearer ${authToken2}`)
        .send(progressData)
        .expect(200);

      expect(response.body).toHaveProperty("id");
      expect(response.body).toHaveProperty("challengeId", challengeId);
      expect(response.body).toHaveProperty("userId", user2.id);
      expect(response.body).toHaveProperty("score", 50);
    });

    it("should return 401 without authentication", async () => {
      if (!challengeId) {
        console.log("No challenge ID available");
        return;
      }

      const response = await request(app)
        .put(`/api/challenges/${challengeId}/progress`)
        .send({ score: 100 })
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });
});
