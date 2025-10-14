const request = require("supertest");
const { createTestApp } = require("./test_helper");
const { supabaseAdmin } = require("../config/supabase");

// Create test app
const app = createTestApp();

describe("Authentication Endpoints", () => {
  let testUser = {
    email: "test@example.com",
    password: "testpass123",
    name: "Test User",
  };

  beforeEach(async () => {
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

  describe("POST /api/auth/register", () => {
    it("should register a new user successfully", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send(testUser)
        .expect(200);

      expect(response.body).toHaveProperty("user");
      expect(response.body).toHaveProperty("token");
      expect(response.body.user.email).toBe(testUser.email);
      expect(response.body.user.name).toBe(testUser.name);
    });

    it("should return 400 for missing required fields", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({ email: testUser.email })
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });

    it("should return 400 for invalid email format", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...testUser,
          email: "invalid-email",
        })
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });

    it("should return 400 for weak password", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...testUser,
          password: "123",
        })
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("POST /api/auth/login", () => {
    beforeEach(async () => {
      // Register user first
      await request(app).post("/api/auth/register").send(testUser);
    });

    it("should login with valid credentials", async () => {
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
    });

    it("should return 401 for invalid credentials", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: testUser.email,
          password: "wrongpassword",
        })
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });

    it("should return 400 for missing credentials", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("GET /api/auth/me", () => {
    let authToken;

    beforeEach(async () => {
      // Register and login user
      const registerResponse = await request(app)
        .post("/api/auth/register")
        .send(testUser);

      authToken = registerResponse.body.token;
    });

    it("should return user profile with valid token", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("id");
      expect(response.body).toHaveProperty("email", testUser.email);
      expect(response.body).toHaveProperty("name", testUser.name);
    });

    it("should return 401 without token", async () => {
      const response = await request(app).get("/api/auth/me").expect(401);

      expect(response.body).toHaveProperty("error");
    });

    it("should return 401 with invalid token", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", "Bearer invalid-token")
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("POST /api/auth/forgot-password", () => {
    it("should send password reset email", async () => {
      const response = await request(app)
        .post("/api/auth/forgot-password")
        .send({ email: testUser.email })
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body).toHaveProperty("message");
    });

    it("should return 400 for missing email", async () => {
      const response = await request(app)
        .post("/api/auth/forgot-password")
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty("error");
    });
  });
});
