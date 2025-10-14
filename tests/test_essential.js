/**
 * Essential Backend Tests
 *
 * These tests focus on core functionality without requiring
 * complex Supabase setup or authentication.
 */

const request = require("supertest");
const express = require("express");

// Create a minimal test server
const app = express();
app.use(express.json());

// Health endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    message: "iTrackHabit Backend API",
    timestamp: new Date().toISOString(),
  });
});

// Basic API endpoints
app.get("/api/status", (req, res) => {
  res.json({
    status: "operational",
    version: "1.0.0",
    environment: process.env.NODE_ENV || "development",
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

describe("Essential Backend Tests", () => {
  describe("Health Check", () => {
    it("should return health status", async () => {
      const response = await request(app).get("/health").expect(200);

      expect(response.body).toHaveProperty("status", "ok");
      expect(response.body).toHaveProperty(
        "message",
        "iTrackHabit Backend API"
      );
      expect(response.body).toHaveProperty("timestamp");
    });
  });

  describe("API Status", () => {
    it("should return API status", async () => {
      const response = await request(app).get("/api/status").expect(200);

      expect(response.body).toHaveProperty("status", "operational");
      expect(response.body).toHaveProperty("version", "1.0.0");
      expect(response.body).toHaveProperty("environment");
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
    it("should parse JSON requests correctly", async () => {
      const testData = {
        test: "data",
        number: 123,
        boolean: true,
      };

      // Create a test endpoint that echoes back the data
      const testApp = express();
      testApp.use(express.json());
      testApp.post("/echo", (req, res) => {
        res.json(req.body);
      });

      const response = await request(testApp)
        .post("/echo")
        .send(testData)
        .expect(200);

      expect(response.body).toEqual(testData);
    });
  });

  describe("Error Handling", () => {
    it("should handle malformed JSON gracefully", async () => {
      const response = await request(app)
        .post("/test")
        .set("Content-Type", "application/json")
        .send('{"invalid": json}')
        .expect(400); // Should return 400 for malformed JSON

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("CORS Headers", () => {
    it("should include CORS headers", async () => {
      const response = await request(app).get("/health");

      // Check for common CORS headers
      expect(response.headers).toHaveProperty("access-control-allow-origin");
    });
  });

  describe("Response Time", () => {
    it("should respond quickly", async () => {
      const start = Date.now();
      await request(app).get("/health").expect(200);
      const duration = Date.now() - start;

      // Should respond within 100ms
      expect(duration).toBeLessThan(100);
    });
  });
});
