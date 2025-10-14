#!/usr/bin/env node

/**
 * Start script for Render deployment
 * This file ensures the server starts correctly on Render
 */

import { spawn } from "child_process";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Set production environment
process.env.NODE_ENV = "production";

// Start the server
const serverPath = join(__dirname, "src", "server.js");
const child = spawn("node", [serverPath], {
  stdio: "inherit",
  env: process.env,
});

child.on("error", (error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});

child.on("exit", (code) => {
  console.log(`Server exited with code ${code}`);
  process.exit(code);
});
