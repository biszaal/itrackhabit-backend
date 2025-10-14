// Netlify Functions backend
exports.handler = async (event, context) => {
  // Enable CORS
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  };

  // Handle preflight requests
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers,
      body: "",
    };
  }

  const { path, httpMethod, body } = event;
  const data = body ? JSON.parse(body) : {};

  // Health check
  if (path === "/api/health" || path === "/health") {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        status: "ok",
        message: "iTrackHabit Backend API",
        timestamp: new Date().toISOString(),
      }),
    };
  }

  // Auth endpoints
  if (path === "/api/auth/login" && httpMethod === "POST") {
    const { email, password } = data;

    if (email && password) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          token: "mock-jwt-token-" + Date.now(),
          user: {
            id: "demo-user",
            email: email,
            name: "Demo User",
          },
        }),
      };
    } else {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: "Email and password required",
        }),
      };
    }
  }

  if (path === "/api/auth/register" && httpMethod === "POST") {
    const { email, password, name } = data;

    if (email && password) {
      return {
        statusCode: 201,
        headers,
        body: JSON.stringify({
          success: true,
          token: "mock-jwt-token-" + Date.now(),
          user: {
            id: "demo-user",
            email: email,
            name: name || "Demo User",
          },
        }),
      };
    } else {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: "Email and password required",
        }),
      };
    }
  }

  if (path === "/api/auth/me" && httpMethod === "GET") {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        user: {
          id: "demo-user",
          email: "demo@example.com",
          name: "Demo User",
        },
      }),
    };
  }

  // Habits endpoints
  if (path === "/api/habits" && httpMethod === "GET") {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify([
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
      ]),
    };
  }

  if (path === "/api/habits" && httpMethod === "POST") {
    const newHabit = {
      id: Date.now().toString(),
      ...data,
      created_at: new Date().toISOString(),
    };
    return {
      statusCode: 201,
      headers,
      body: JSON.stringify(newHabit),
    };
  }

  // User profile
  if (path === "/api/users/profile" && httpMethod === "GET") {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        id: "demo-user",
        email: "demo@example.com",
        name: "Demo User",
        created_at: new Date().toISOString(),
      }),
    };
  }

  // Friends
  if (path === "/api/friends" && httpMethod === "GET") {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify([]),
    };
  }

  // Challenges
  if (path === "/api/challenges" && httpMethod === "GET") {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify([]),
    };
  }

  // Default response
  return {
    statusCode: 404,
    headers,
    body: JSON.stringify({
      error: "Not Found",
      message: "Endpoint not found",
      path: path,
      method: httpMethod,
    }),
  };
};
