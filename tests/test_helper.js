/**
 * Test helper utilities for backend tests
 */

const request = require("supertest");

// Create a test helper that properly handles the Express app
const createTestApp = () => {
  // Set test environment
  process.env.NODE_ENV = "test";

  // Import the app dynamically to avoid ES module issues
  const app = require("../src/server").default;
  return app;
};

// Helper to make authenticated requests
const authenticatedRequest = (app, token) => {
  return request(app).set("Authorization", `Bearer ${token}`);
};

// Helper to create test user data
const createTestUser = (email = "test@example.com") => ({
  email,
  password: "testpass123",
  name: "Test User",
});

// Helper to wait for async operations
const waitFor = (ms = 100) => new Promise((resolve) => setTimeout(resolve, ms));

module.exports = {
  createTestApp,
  authenticatedRequest,
  createTestUser,
  waitFor,
};
