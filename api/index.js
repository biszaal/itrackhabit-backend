import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with environment variables
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Create Supabase client
const supabase = supabaseUrl && supabaseServiceKey 
  ? createClient(supabaseUrl, supabaseServiceKey)
  : null;

export default function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // Health check endpoint
  if (req.url === '/health' || req.url === '/api/health') {
    return res.status(200).json({
      status: 'ok',
      message: 'iTrackHabit Backend API',
      timestamp: new Date().toISOString(),
      supabase: supabase ? 'connected' : 'not configured'
    });
  }

  // Check if Supabase is configured
  if (!supabase) {
    return res.status(500).json({
      error: 'Backend not configured',
      message: 'Missing Supabase environment variables',
      required: ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']
    });
  }

  // Handle different routes
  const { pathname } = new URL(req.url, `http://${req.headers.host}`);
  
  // User routes
  if (pathname === '/api/users/profile' && req.method === 'GET') {
    return handleUserProfile(req, res);
  }
  
  // Habits routes
  if (pathname === '/api/habits' && req.method === 'GET') {
    return handleGetHabits(req, res);
  }
  
  if (pathname === '/api/habits' && req.method === 'POST') {
    return handleCreateHabit(req, res);
  }
  
  // Progress routes
  if (pathname.startsWith('/api/habits/') && pathname.endsWith('/progress') && req.method === 'GET') {
    return handleGetProgress(req, res);
  }
  
  if (pathname.startsWith('/api/habits/') && pathname.endsWith('/progress') && req.method === 'POST') {
    return handleCreateProgress(req, res);
  }
  
  // Friends routes
  if (pathname === '/api/friends' && req.method === 'GET') {
    return handleGetFriends(req, res);
  }
  
  // Challenges routes
  if (pathname === '/api/challenges' && req.method === 'GET') {
    return handleGetChallenges(req, res);
  }

  // Default response
  res.status(404).json({
    error: 'Not Found',
    message: 'Endpoint not found',
    available: [
      'GET /health',
      'GET /api/health',
      'GET /api/users/profile',
      'GET /api/habits',
      'POST /api/habits',
      'GET /api/habits/:id/progress',
      'POST /api/habits/:id/progress',
      'GET /api/friends',
      'GET /api/challenges'
    ]
  });
}

// Helper functions for each route
async function handleUserProfile(req, res) {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', 'demo-user-id') // For demo purposes
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function handleGetHabits(req, res) {
  try {
    const { data, error } = await supabase
      .from('habits')
      .select('*')
      .eq('user_id', 'demo-user-id') // For demo purposes
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function handleCreateHabit(req, res) {
  try {
    const { name, description, target_value, category, color, is_time_based } = req.body;
    
    const { data, error } = await supabase
      .from('habits')
      .insert({
        user_id: 'demo-user-id', // For demo purposes
        name,
        description,
        target_value,
        category,
        color,
        is_time_based
      })
      .select();

    if (error) throw error;
    res.status(201).json(data[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function handleGetProgress(req, res) {
  try {
    const habitId = req.url.split('/')[3]; // Extract habit ID from URL
    const { data, error } = await supabase
      .from('habit_progress')
      .select('*')
      .eq('habit_id', habitId)
      .eq('user_id', 'demo-user-id') // For demo purposes
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function handleCreateProgress(req, res) {
  try {
    const habitId = req.url.split('/')[3]; // Extract habit ID from URL
    const { value, notes } = req.body;
    
    const { data, error } = await supabase
      .from('habit_progress')
      .insert({
        habit_id: habitId,
        user_id: 'demo-user-id', // For demo purposes
        value,
        notes
      })
      .select();

    if (error) throw error;
    res.status(201).json(data[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function handleGetFriends(req, res) {
  try {
    const { data, error } = await supabase
      .from('friendships')
      .select(`
        *,
        friend:friendships!friendships_friend_id_fkey(*)
      `)
      .eq('user_id', 'demo-user-id'); // For demo purposes

    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function handleGetChallenges(req, res) {
  try {
    const { data, error } = await supabase
      .from('challenges')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}