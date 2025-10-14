// Simple working backend for deployment
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'iTrackHabit Backend API',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'iTrackHabit Backend API',
    timestamp: new Date().toISOString()
  });
});

// Auth endpoints
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  if (email && password) {
    res.json({
      token: 'mock-jwt-token-' + Date.now(),
      user: {
        id: 'demo-user',
        email: email,
        name: 'Demo User'
      }
    });
  } else {
    res.status(400).json({
      error: 'Email and password required'
    });
  }
});

app.post('/api/auth/register', (req, res) => {
  const { email, password, name } = req.body;
  
  if (email && password) {
    res.status(201).json({
      token: 'mock-jwt-token-' + Date.now(),
      user: {
        id: 'demo-user',
        email: email,
        name: name || 'Demo User'
      }
    });
  } else {
    res.status(400).json({
      error: 'Email and password required'
    });
  }
});

app.get('/api/auth/me', (req, res) => {
  res.json({
    user: {
      id: 'demo-user',
      email: 'demo@example.com',
      name: 'Demo User'
    }
  });
});

// Habits endpoints
app.get('/api/habits', (req, res) => {
  res.json([
    {
      id: '1',
      name: 'Drink Water',
      description: 'Stay hydrated',
      target_value: 8,
      category: 'Health',
      color: '#4CAF50',
      is_time_based: false,
      created_at: new Date().toISOString()
    },
    {
      id: '2',
      name: 'Exercise',
      description: 'Daily workout',
      target_value: 30,
      category: 'Fitness',
      color: '#2196F3',
      is_time_based: true,
      created_at: new Date().toISOString()
    }
  ]);
});

app.post('/api/habits', (req, res) => {
  const newHabit = {
    id: Date.now().toString(),
    ...req.body,
    created_at: new Date().toISOString()
  };
  res.status(201).json(newHabit);
});

// User profile
app.get('/api/users/profile', (req, res) => {
  res.json({
    id: 'demo-user',
    email: 'demo@example.com',
    name: 'Demo User',
    created_at: new Date().toISOString()
  });
});

// Friends
app.get('/api/friends', (req, res) => {
  res.json([]);
});

// Challenges
app.get('/api/challenges', (req, res) => {
  res.json([]);
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
