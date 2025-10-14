const request = require("supertest");
const { createTestApp } = require("./test_helper");

// Create test app
const app = createTestApp();

describe("Simple API Tests", () => {
  describe("GET /health", () => {
    it("should return health status", async () => {
      const response = await request(app).get("/health").expect(200);

      expect(response.body).toHaveProperty("status", "ok");
      expect(response.body).toHaveProperty(
        "message",
        "iTrackHabit Backend API"
      );
    });
  });

  describe("404 Handler", () => {
    it("should return 404 for non-existent endpoint", async () => {
      const response = await request(app)
        .get("/non-existent-endpoint")
        .expect(404);

      expect(response.body).toHaveProperty("error", "Endpoint not found");
    });
  });

  describe("Authentication Required Endpoints", () => {
    it("should return 401 for protected endpoints without token", async () => {
      const response = await request(app).get("/api/habits").expect(401);

      expect(response.body).toHaveProperty("error");
    });

    it("should return 401 for habits creation without token", async () => {
      const response = await request(app)
        .post("/api/habits")
        .send({
          title: "Test Habit",
          frequency: "daily",
        })
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });
});
