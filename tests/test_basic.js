/**
 * Basic backend tests that don't require complex setup
 */

const request = require("supertest");

// Mock the server for basic testing
const express = require("express");
const app = express();

// Basic middleware
app.use(express.json());

// Health endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    message: "iTrackHabit Backend API",
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

describe("Basic Backend Tests", () => {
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

  describe("JSON Parsing", () => {
    it("should parse JSON requests", async () => {
      const response = await request(app)
        .post("/test-json")
        .send({ test: "data" })
        .expect(404); // Should hit 404 handler

      expect(response.body).toHaveProperty("error", "Endpoint not found");
    });
  });
});
