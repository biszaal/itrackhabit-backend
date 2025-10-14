/**
 * Mock Authentication for Tests
 * 
 * This file provides mock authentication that bypasses
 * Supabase and JWT verification for testing purposes.
 */

const jwt = require('jsonwebtoken');

// Mock user data for testing
const mockUsers = {
  'test@example.com': {
    id: 'test-user-123',
    email: 'test@example.com',
    name: 'Test User',
    subscription_status: 'free'
  },
  'user1@example.com': {
    id: 'user-1-123',
    email: 'user1@example.com', 
    name: 'User One',
    subscription_status: 'free'
  },
  'user2@example.com': {
    id: 'user-2-123',
    email: 'user2@example.com',
    name: 'User Two', 
    subscription_status: 'free'
  }
};

// Mock JWT secret for testing
const MOCK_JWT_SECRET = 'test-secret-key';

/**
 * Generate a mock JWT token for testing
 */
function generateMockToken(userEmail) {
  const user = mockUsers[userEmail];
  if (!user) {
    throw new Error(`Mock user not found: ${userEmail}`);
  }
  
  return jwt.sign(
    { 
      sub: user.id,
      email: user.email,
      aud: 'authenticated',
      role: 'authenticated'
    },
    MOCK_JWT_SECRET,
    { expiresIn: '1h' }
  );
}

/**
 * Verify a mock JWT token
 */
function verifyMockToken(token) {
  try {
    const decoded = jwt.verify(token, MOCK_JWT_SECRET);
    const user = mockUsers[decoded.email];
    return { user, error: null };
  } catch (error) {
    return { user: null, error };
  }
}

/**
 * Mock authentication middleware
 */
function mockAuthMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return res.status(401).json({ error: "Missing authorization header" });
  }
  
  const token = authHeader.replace('Bearer ', '');
  
  // Try to verify the token
  const { user, error } = verifyMockToken(token);
  
  if (error || !user) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
  
  // Add user to request object
  req.user = user;
  next();
}

/**
 * Mock user registration
 */
function mockRegister(userData) {
  const { email, password, name } = userData;
  
  // Check if user already exists
  if (mockUsers[email]) {
    throw new Error('User already exists');
  }
  
  // Create new mock user
  const userId = `user-${Date.now()}`;
  const newUser = {
    id: userId,
    email,
    name,
    subscription_status: 'free'
  };
  
  mockUsers[email] = newUser;
  
  // Generate token
  const token = generateMockToken(email);
  
  return {
    user: newUser,
    token
  };
}

/**
 * Mock user login
 */
function mockLogin(credentials) {
  const { email, password } = credentials;
  
  const user = mockUsers[email];
  if (!user) {
    throw new Error('Invalid credentials');
  }
  
  const token = generateMockToken(email);
  
  return {
    user,
    token
  };
}

module.exports = {
  generateMockToken,
  verifyMockToken,
  mockAuthMiddleware,
  mockRegister,
  mockLogin,
  mockUsers
};
