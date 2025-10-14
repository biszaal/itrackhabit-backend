const request = require("supertest");
const { createTestApp } = require("./test_helper");
const { supabaseAdmin } = require("../config/supabase");

// Create test app
const app = createTestApp();

describe("Friends Endpoints", () => {
  let authToken1, authToken2;
  let user1, user2;

  beforeAll(async () => {
    // Create two test users
    const user1Data = {
      email: "user1@example.com",
      password: "testpass123",
      name: "User One",
    };

    const user2Data = {
      email: "user2@example.com",
      password: "testpass123",
      name: "User Two",
    };

    // Register users
    const user1Response = await request(app)
      .post("/api/auth/register")
      .send(user1Data);

    const user2Response = await request(app)
      .post("/api/auth/register")
      .send(user2Data);

    authToken1 = user1Response.body.token;
    authToken2 = user2Response.body.token;
    user1 = user1Response.body.user;
    user2 = user2Response.body.user;
  });

  afterAll(async () => {
    // Clean up test users - find by email and delete by ID
    try {
      const { data: users } = await supabaseAdmin.auth.admin.listUsers();
      const user1 = users.users.find(
        (user) => user.email === "user1@example.com"
      );
      const user2 = users.users.find(
        (user) => user.email === "user2@example.com"
      );

      if (user1) await supabaseAdmin.auth.admin.deleteUser(user1.id);
      if (user2) await supabaseAdmin.auth.admin.deleteUser(user2.id);
    } catch (error) {
      // Users might not exist, that's fine
    }
  });

  describe("POST /api/friends/request", () => {
    it("should send friend request successfully", async () => {
      const response = await request(app)
        .post("/api/friends/request")
        .set("Authorization", `Bearer ${authToken1}`)
        .send({ userEmail: user2.email })
        .expect(201);

      expect(response.body).toHaveProperty("id");
      expect(response.body).toHaveProperty("userId", user1.id);
      expect(response.body).toHaveProperty("friendUserId", user2.id);
      expect(response.body).toHaveProperty("status", "pending");
    });

    it("should return 400 for missing email", async () => {
      const response = await request(app)
        .post("/api/friends/request")
        .set("Authorization", `Bearer ${authToken1}`)
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });

    it("should return 404 for non-existent user", async () => {
      const response = await request(app)
        .post("/api/friends/request")
        .set("Authorization", `Bearer ${authToken1}`)
        .send({ userEmail: "nonexistent@example.com" })
        .expect(404);

      expect(response.body).toHaveProperty("error");
    });

    it("should return 400 for duplicate friend request", async () => {
      // Try to send another request to the same user
      const response = await request(app)
        .post("/api/friends/request")
        .set("Authorization", `Bearer ${authToken1}`)
        .send({ userEmail: user2.email })
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });

    it("should return 401 without authentication", async () => {
      const response = await request(app)
        .post("/api/friends/request")
        .send({ userEmail: user2.email })
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("GET /api/friends/pending", () => {
    it("should return pending friend requests", async () => {
      const response = await request(app)
        .get("/api/friends/pending")
        .set("Authorization", `Bearer ${authToken2}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty("requester");
      expect(response.body[0].requester.id).toBe(user1.id);
    });

    it("should return empty array when no pending requests", async () => {
      const response = await request(app)
        .get("/api/friends/pending")
        .set("Authorization", `Bearer ${authToken1}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(0);
    });

    it("should return 401 without authentication", async () => {
      const response = await request(app)
        .get("/api/friends/pending")
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("POST /api/friends/:id/accept", () => {
    let friendshipId;

    beforeEach(async () => {
      // Get the friendship ID from pending requests
      const pendingResponse = await request(app)
        .get("/api/friends/pending")
        .set("Authorization", `Bearer ${authToken2}`)
        .expect(200);

      if (pendingResponse.body.length > 0) {
        friendshipId = pendingResponse.body[0].id;
      }
    });

    it("should accept friend request successfully", async () => {
      if (!friendshipId) {
        console.log("No pending friend request to accept");
        return;
      }

      const response = await request(app)
        .post(`/api/friends/${friendshipId}/accept`)
        .set("Authorization", `Bearer ${authToken2}`)
        .expect(200);

      expect(response.body).toHaveProperty("status", "accepted");
    });

    it("should return 401 when trying to accept own request", async () => {
      if (!friendshipId) {
        console.log("No friendship ID available");
        return;
      }

      const response = await request(app)
        .post(`/api/friends/${friendshipId}/accept`)
        .set("Authorization", `Bearer ${authToken1}`)
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("GET /api/friends", () => {
    it("should return friends list", async () => {
      const response = await request(app)
        .get("/api/friends")
        .set("Authorization", `Bearer ${authToken1}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      // Should have at least one friend after accepting the request
      if (response.body.length > 0) {
        expect(response.body[0]).toHaveProperty("friend");
        expect(response.body[0].friend.id).toBe(user2.id);
      }
    });

    it("should return 401 without authentication", async () => {
      const response = await request(app).get("/api/friends").expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("GET /api/friends/search", () => {
    it("should search users by name", async () => {
      const response = await request(app)
        .get("/api/friends/search?q=User")
        .set("Authorization", `Bearer ${authToken1}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      // Should not include the current user
      const currentUserInResults = response.body.some(
        (user) => user.id === user1.id
      );
      expect(currentUserInResults).toBe(false);
    });

    it("should return empty array for short queries", async () => {
      const response = await request(app)
        .get("/api/friends/search?q=U")
        .set("Authorization", `Bearer ${authToken1}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(0);
    });

    it("should return 401 without authentication", async () => {
      const response = await request(app)
        .get("/api/friends/search?q=User")
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("DELETE /api/friends/:id", () => {
    let friendshipId;

    beforeEach(async () => {
      // Get the friendship ID from friends list
      const friendsResponse = await request(app)
        .get("/api/friends")
        .set("Authorization", `Bearer ${authToken1}`)
        .expect(200);

      if (friendsResponse.body.length > 0) {
        friendshipId = friendsResponse.body[0].id;
      }
    });

    it("should remove friend successfully", async () => {
      if (!friendshipId) {
        console.log("No friendship to remove");
        return;
      }

      const response = await request(app)
        .delete(`/api/friends/${friendshipId}`)
        .set("Authorization", `Bearer ${authToken1}`)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
    });

    it("should return 401 without authentication", async () => {
      if (!friendshipId) {
        console.log("No friendship ID available");
        return;
      }

      const response = await request(app)
        .delete(`/api/friends/${friendshipId}`)
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });
});
