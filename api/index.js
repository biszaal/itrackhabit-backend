// Standalone Vercel serverless function - no external dependencies
export default function handler(req, res) {
  // Enable CORS
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET,OPTIONS,PATCH,DELETE,POST,PUT"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  const { pathname } = new URL(req.url, `http://${req.headers.host}`);

  // Health check
  if (pathname === "/health" || pathname === "/api/health") {
    return res.status(200).json({
      status: "ok",
      message: "iTrackHabit Backend API",
      timestamp: new Date().toISOString(),
    });
  }

  // Auth endpoints
  if (pathname === "/api/auth/login" && req.method === "POST") {
    const { email, password } = req.body;

    if (email && password) {
      return res.status(200).json({
        token: "mock-jwt-token-" + Date.now(),
        user: {
          id: "demo-user",
          email: email,
          name: "Demo User",
        },
      });
    } else {
      return res.status(400).json({
        error: "Email and password required",
      });
    }
  }

  if (pathname === "/api/auth/register" && req.method === "POST") {
    const { email, password, name } = req.body;

    if (email && password) {
      return res.status(201).json({
        token: "mock-jwt-token-" + Date.now(),
        user: {
          id: "demo-user",
          email: email,
          name: name || "Demo User",
        },
      });
    } else {
      return res.status(400).json({
        error: "Email and password required",
      });
    }
  }

  if (pathname === "/api/auth/me" && req.method === "GET") {
    return res.status(200).json({
      user: {
        id: "demo-user",
        email: "demo@example.com",
        name: "Demo User",
      },
    });
  }

  // Habits endpoints
  if (pathname === "/api/habits" && req.method === "GET") {
    return res.status(200).json([
      {
        id: "1",
        name: "Drink Water",
        description: "Stay hydrated",
        target_value: 8,
        category: "Health",
        color: "#4CAF50",
        is_time_based: false,
        created_at: new Date().toISOString(),
      },
      {
        id: "2",
        name: "Exercise",
        description: "Daily workout",
        target_value: 30,
        category: "Fitness",
        color: "#2196F3",
        is_time_based: true,
        created_at: new Date().toISOString(),
      },
    ]);
  }

  if (pathname === "/api/habits" && req.method === "POST") {
    const newHabit = {
      id: Date.now().toString(),
      ...req.body,
      created_at: new Date().toISOString(),
    };
    return res.status(201).json(newHabit);
  }

  // User profile
  if (pathname === "/api/users/profile" && req.method === "GET") {
    return res.status(200).json({
      id: "demo-user",
      email: "demo@example.com",
      name: "Demo User",
      created_at: new Date().toISOString(),
    });
  }

  // Friends
  if (pathname === "/api/friends" && req.method === "GET") {
    return res.status(200).json([]);
  }

  // Challenges
  if (pathname === "/api/challenges" && req.method === "GET") {
    return res.status(200).json([]);
  }

  if (pathname === "/api/challenges/active" && req.method === "GET") {
    return res.status(200).json([]);
  }

  if (pathname === "/api/challenges/available" && req.method === "GET") {
    return res.status(200).json([]);
  }

  // Default response
  res.status(404).json({
    error: "Not Found",
    message: "Endpoint not found",
    path: pathname,
    method: req.method,
  });
}
