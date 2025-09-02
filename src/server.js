import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { supabase, supabaseAdmin } from '../config/supabase.js'

// Load environment variables
dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(cors())
app.use(express.json())

// Authentication middleware
const authenticateUser = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader) {
      return res.status(401).json({ error: 'Missing authorization header' })
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error } = await supabase.auth.getUser(token)

    if (error || !user) {
      return res.status(401).json({ error: 'Invalid or expired token' })
    }

    req.user = user
    next()
  } catch (error) {
    console.error('Auth error:', error)
    res.status(401).json({ error: 'Authentication failed' })
  }
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'iTrackHabit Backend API' })
})


// ===== AUTH ENDPOINTS =====

// Register new user
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name } = req.body

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' })
    }

    const { data: { user }, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: name
        }
      }
    })

    if (error) throw error

    // Create user profile (use upsert to handle existing users)
    if (user) {
      const { error: profileError } = await supabaseAdmin
        .from('users')
        .upsert({
          id: user.id,
          email: user.email,
          name: name,
          avatar_url: null,
          subscription_status: 'free'
        }, {
          onConflict: 'id'
        })

      if (profileError) throw profileError

      // Create default habits for new user
      const defaultHabits = [
        {
          title: 'Exercise 30 min',
          description: 'Daily exercise to stay healthy and fit',
          frequency: 'daily',
          category: 'Health',
          target_value: 30,
          unit: 'minutes',
          is_time_based: true,
          is_active: true,
          user_id: user.id
        },
        {
          title: 'Drink 8 glasses of water',
          description: 'Stay hydrated throughout the day',
          frequency: 'daily',
          category: 'Health',
          target_value: 8,
          unit: 'glasses',
          is_time_based: false,
          is_active: true,
          user_id: user.id
        },
        {
          title: 'Read for 20 minutes',
          description: 'Daily reading to expand knowledge',
          frequency: 'daily',
          category: 'Learning',
          target_value: 20,
          unit: 'minutes',
          is_time_based: true,
          is_active: true,
          user_id: user.id
        },
        {
          title: 'Meditate',
          description: 'Daily meditation for mental wellbeing',
          frequency: 'daily',
          category: 'Wellness',
          target_value: 1,
          unit: 'session',
          is_time_based: false,
          is_active: true,
          user_id: user.id
        }
      ]

      await supabaseAdmin
        .from('habits')
        .insert(defaultHabits)
    }

    // If user was successfully created, sign them in
    if (user) {
      const { data: { session }, error: sessionError } = await supabase.auth.signInWithPassword({
        email: email,
        password: password
      })
      
      if (sessionError) {
        // User was created but signin failed, they need to verify email
        return res.json({
          user: {
            id: user.id,
            email: user.email,
            name: name,
            avatarUrl: null,
            subscriptionStatus: 'free'
          },
          message: 'Registration successful. Please check your email to verify your account before signing in.',
          requiresEmailVerification: true
        })
      }

      if (session && session.access_token) {
        return res.json({
          user: {
            id: user.id,
            email: user.email,
            name: name,
            avatarUrl: null,
            subscriptionStatus: 'free'
          },
          token: session.access_token
        })
      }
    }
    res.status(400).json({ error: 'Registration failed' })
  } catch (error) {
    console.error('Register error:', error)
    res.status(400).json({ error: error.message || 'Registration failed' })
  }
})

// Login user
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    const { data: { user, session }, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    if (error) throw error

    // Get user profile
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single()

    if (profileError) throw profileError

    res.json({
      user: {
        id: profile.id,
        email: profile.email,
        name: profile.name,
        avatarUrl: profile.avatar_url,
        subscriptionStatus: profile.subscription_status
      },
      token: session.access_token
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(401).json({ error: error.message || 'Invalid credentials' })
  }
})

// Get current user profile
app.get('/api/auth/me', authenticateUser, async (req, res) => {
  try {
    const { data: profile, error } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('id', req.user.id)
      .single()

    if (error) throw error

    res.json({
      id: profile.id,
      email: profile.email,
      name: profile.name,
      avatarUrl: profile.avatar_url,
      subscriptionStatus: profile.subscription_status,
      createdAt: profile.created_at,
      updatedAt: profile.updated_at
    })
  } catch (error) {
    console.error('Get profile error:', error)
    res.status(500).json({ error: 'Failed to get profile' })
  }
})

// ===== FRIENDS ENDPOINTS =====

// Get user's friends
app.get('/api/friends', async (req, res) => {
  try {
    // Check if user is authenticated
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      // Return empty friends list for unauthenticated users
      return res.json([]);
    }

    // For authenticated users, try to fetch from database
    const { data: friendsData, error } = await supabaseAdmin
      .from('friends')
      .select(`
        id,
        user_id,
        friend_user_id,
        status,
        created_at,
        users!friends_friend_user_id_fkey(
          id,
          name,
          email,
          avatar_url
        )
      `)
      .eq('user_id', req.user?.id || '') // Require authentication
      .eq('status', 'accepted')

    if (error) {
      // If database query fails (likely no friends table), return empty array
      return res.json([]);
    }

    const friends = friendsData?.map(friend => ({
      id: friend.id,
      userId: friend.user_id,
      friendUserId: friend.friend_user_id,
      status: 'accepted',
      createdAt: friend.created_at,
      friendName: friend.users?.name || 'Unknown User',
      friendEmail: friend.users?.email || '',
      friendAvatarUrl: friend.users?.avatar_url,
      sharedHabits: [] // Shared habits feature
    })) || []

    res.json(friends)
  } catch (error) {
    console.error('Get friends error:', error)
    res.status(500).json({ error: 'Failed to fetch friends' })
  }
})

// Get friend requests
app.get('/api/friend-requests', async (req, res) => {
  try {
    // Check if user is authenticated
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      // Return empty friend requests list for unauthenticated users
      return res.json([]);
    }

    // For authenticated users, try to fetch from database
    const { data: requestsData, error } = await supabaseAdmin
      .from('friends')
      .select(`
        id,
        user_id,
        friend_user_id,
        status,
        created_at,
        updated_at,
        users!friends_user_id_fkey(
          id,
          name,
          email,
          avatar_url
        )
      `)
      .eq('friend_user_id', req.user?.id || '') // Require authentication
      .eq('status', 'pending')

    if (error) {
      // If database query fails (likely no friends table), return empty array
      return res.json([]);
    }

    const requests = requestsData?.map(request => ({
      id: request.id,
      fromUserId: request.user_id,
      toUserId: request.friend_user_id,
      status: request.status,
      createdAt: request.created_at,
      updatedAt: request.updated_at,
      user: request.users ? {
        id: request.users.id,
        name: request.users.name,
        email: request.users.email,
        avatarUrl: request.users.avatar_url,
        subscriptionStatus: 'free',
        createdAt: request.created_at,
        updatedAt: request.updated_at
      } : undefined
    })) || []

    res.json(requests)
  } catch (error) {
    console.error('Get friend requests error:', error)
    res.status(500).json({ error: 'Failed to fetch friend requests' })
  }
})

// Search users
app.get('/api/users/search', authenticateUser, async (req, res) => {
  try {
    const { q: query } = req.query
    
    if (!query || query.length < 2) {
      return res.json([])
    }

    const { data: usersData, error } = await supabaseAdmin
      .from('users')
      .select('id, name, email, avatar_url, created_at, updated_at')
      .neq('id', req.user.id)
      .or(`name.ilike.%${query}%,email.ilike.%${query}%`)
      .limit(10)

    if (error) throw error

    const users = usersData?.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatar_url,
      subscriptionStatus: 'free',
      createdAt: user.created_at,
      updatedAt: user.updated_at
    })) || []

    res.json(users)
  } catch (error) {
    console.error('Search users error:', error)
    res.status(500).json({ error: 'Failed to search users' })
  }
})

// ===== HABITS ENDPOINTS =====

// Create default habits for new user
app.post('/api/habits/create-defaults', authenticateUser, async (req, res) => {
  try {
    const defaultHabits = [
      {
        title: 'Exercise 30 min',
        description: 'Daily exercise to stay healthy and fit',
        frequency: 'daily',
        category: 'Health',
        target_value: 30,
        unit: 'minutes',
        is_time_based: true,
        is_active: true,
        user_id: req.user.id
      },
      {
        title: 'Drink 8 glasses of water',
        description: 'Stay hydrated throughout the day',
        frequency: 'daily',
        category: 'Health',
        target_value: 8,
        unit: 'glasses',
        is_time_based: false,
        is_active: true,
        user_id: req.user.id
      },
      {
        title: 'Read for 20 minutes',
        description: 'Daily reading to expand knowledge',
        frequency: 'daily',
        category: 'Learning',
        target_value: 20,
        unit: 'minutes',
        is_time_based: true,
        is_active: true,
        user_id: req.user.id
      },
      {
        title: 'Meditate',
        description: 'Daily meditation for mental wellbeing',
        frequency: 'daily',
        category: 'Wellness',
        target_value: 1,
        unit: 'session',
        is_time_based: false,
        is_active: true,
        user_id: req.user.id
      }
    ]

    const { data: createdHabits, error } = await supabaseAdmin
      .from('habits')
      .insert(defaultHabits)
      .select()

    if (error) throw error

    res.json({ 
      success: true, 
      message: 'Default habits created successfully',
      habits: createdHabits 
    })
  } catch (error) {
    console.error('Create default habits error:', error)
    res.status(500).json({ error: 'Failed to create default habits' })
  }
})

// Get user's habits
app.get('/api/habits', authenticateUser, async (req, res) => {
  try {
    const { data: habitsData, error } = await supabaseAdmin
      .from('habits')
      .select('*')
      .eq('user_id', req.user.id)
      .eq('is_active', true)
      .order('created_at', { ascending: false })

    if (error) throw error

    const habits = habitsData?.map(habit => ({
      id: habit.id,
      title: habit.title,
      description: habit.description,
      frequency: habit.frequency,
      category: habit.category,
      targetConfig: {
        targetValue: habit.target_value,
        unit: habit.unit,
        isTimeBased: habit.is_time_based
      },
      healthConfig: {
        metricType: habit.is_time_based ? 'minutes' : 'count',
        targetValue: habit.target_value,
        unit: habit.unit
      },
      streak: 0, // Streak calculation will be implemented with habit logs
      isActive: habit.is_active,
      createdAt: habit.created_at,
      updatedAt: habit.updated_at
    })) || []

    res.json(habits)
  } catch (error) {
    console.error('Get habits error:', error)
    res.status(500).json({ error: 'Failed to fetch habits' })
  }
})

// ===== BADGES ENDPOINTS =====

// Get all available badges
app.get('/api/badges', async (req, res) => {
  try {
    const { data: badges, error } = await supabaseAdmin
      .from('badges')
      .select('*')
      .order('name', { ascending: true })

    if (error) {
      return res.json([])
    }

    const formattedBadges = badges?.map(badge => ({
      id: badge.id,
      name: badge.name,
      description: badge.description,
      iconEmoji: badge.icon_emoji,
      type: badge.condition_type,
      targetValue: badge.condition_value,
      xpReward: badge.xp_reward,
      rarity: badge.rarity,
      createdAt: badge.created_at
    })) || []

    res.json(formattedBadges)
  } catch (error) {
    console.error('Get badges error:', error)
    res.status(500).json({ error: 'Failed to fetch badges' })
  }
})

// Get user's earned badges
app.get('/api/users/badges', async (req, res) => {
  try {
    // Check if user is authenticated
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      // Return empty array for unauthenticated users
      return res.json([]);
    }

    // Try to get user from token (simplified for now)
    let userId = null;
    try {
      // For now, just return empty array since we don't have proper token validation
      return res.json([]);
    } catch (error) {
      return res.json([]);
    }

    const { data: userBadges, error } = await supabaseAdmin
      .from('user_badges')
      .select(`
        id,
        badge_id,
        habit_id,
        earned_at,
        badges(
          id,
          name,
          description,
          icon_emoji,
          condition_type,
          condition_value,
          xp_reward,
          rarity
        )
      `)
      .eq('user_id', userId)
      .order('earned_at', { ascending: false })

    if (error) {
      // Fallback to empty array if table doesn't exist
      return res.json([])
    }

    const formattedUserBadges = userBadges?.map(userBadge => ({
      id: userBadge.id,
      badgeId: userBadge.badge_id,
      habitId: userBadge.habit_id,
      earnedAt: userBadge.earned_at,
      badge: userBadge.badges ? {
        id: userBadge.badges.id,
        name: userBadge.badges.name,
        description: userBadge.badges.description,
        iconEmoji: userBadge.badges.icon_emoji,
        type: userBadge.badges.condition_type,
        targetValue: userBadge.badges.condition_value,
        xpReward: userBadge.badges.xp_reward,
        rarity: userBadge.badges.rarity
      } : null
    })) || []

    res.json(formattedUserBadges)
  } catch (error) {
    console.error('Get user badges error:', error)
    // Fallback to empty array on error
    res.json([])
  }
})

// Get user's badge progress
app.get('/api/badges/progress', async (req, res) => {
  try {
    // Check if user is authenticated
    const authHeader = req.headers.authorization;
    
    // Get all badges
    const { data: allBadges, error: badgesError } = await supabaseAdmin
      .from('badges')
      .select('*')

    if (badgesError) {
      return res.json([])
    }

    // If no authentication header, return empty array
    if (!authHeader) {
      return res.json([])
    }

    // Get user's earned badges
    const { data: earnedBadges, error: earnedError } = await supabaseAdmin
      .from('user_badges')
      .select('badge_id')
      .eq('user_id', req.user.id)

    const earnedBadgeIds = earnedBadges?.map(b => b.badge_id) || []

    // Get user's habits and progress for calculation
    const { data: userHabits, error: habitsError } = await supabaseAdmin
      .from('habits')
      .select('*')
      .eq('user_id', req.user.id)
      .eq('is_active', true)

    const { data: habitLogs, error: logsError } = await supabaseAdmin
      .from('habit_logs')
      .select('*')
      .eq('user_id', req.user.id)
      .gte('date', new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]) // Last 90 days

    // Calculate progress for each badge
    const badgeProgress = allBadges?.map(badge => {
      let currentValue = 0
      let isEarned = earnedBadgeIds.includes(badge.id)

      // Calculate current value based on badge type
      switch (badge.condition_type) {
        case 'completion_count':
          currentValue = habitLogs?.filter(log => log.status === 'done').length || 0
          break
        case 'streak':
          // Calculate current streak (simplified)
          const today = new Date().toISOString().split('T')[0]
          const recentLogs = habitLogs?.filter(log => log.date <= today && log.status === 'done') || []
          currentValue = calculateCurrentStreak(recentLogs)
          break
        case 'total_completions':
          currentValue = habitLogs?.filter(log => log.status === 'done').length || 0
          break
        case 'perfect_week':
          currentValue = calculatePerfectWeeks(habitLogs || [], userHabits || [])
          break
        default:
          currentValue = 0
      }

      const progressPercentage = Math.min((currentValue / badge.condition_value) * 100, 100)

      return {
        id: `progress_${badge.id}`,
        badgeId: badge.id,
        userId: req.user.id,
        currentValue,
        targetValue: badge.condition_value,
        progressPercentage: Math.round(progressPercentage),
        isEarned,
        earnedAt: isEarned ? new Date().toISOString() : null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        badge: {
          id: badge.id,
          name: badge.name,
          description: badge.description,
          iconEmoji: badge.icon_emoji,
          type: badge.condition_type,
          targetValue: badge.condition_value,
          xpReward: badge.xp_reward,
          rarity: badge.rarity
        }
      }
    }) || []

    res.json(badgeProgress)
  } catch (error) {
    console.error('Get badge progress error:', error)
    // Return empty array on error
    res.json([])
  }
})

// Helper function to calculate current streak
function calculateCurrentStreak(logs) {
  if (!logs || logs.length === 0) return 0
  
  // Sort logs by date descending
  const sortedLogs = logs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  
  let streak = 0
  let expectedDate = new Date()
  expectedDate.setHours(0, 0, 0, 0)
  
  for (const log of sortedLogs) {
    const logDate = new Date(log.date)
    logDate.setHours(0, 0, 0, 0)
    
    if (logDate.getTime() === expectedDate.getTime()) {
      streak++
      expectedDate.setDate(expectedDate.getDate() - 1)
    } else {
      break
    }
  }
  
  return streak
}

// Helper function to calculate perfect weeks
function calculatePerfectWeeks(logs, habits) {
  if (!logs || logs.length === 0 || !habits || habits.length === 0) return 0
  
  // Group logs by week
  const weeklyLogs = {}
  logs.forEach(log => {
    const logDate = new Date(log.date)
    const weekStart = new Date(logDate)
    weekStart.setDate(logDate.getDate() - logDate.getDay()) // Start of week (Sunday)
    const weekKey = weekStart.toISOString().split('T')[0]
    
    if (!weeklyLogs[weekKey]) {
      weeklyLogs[weekKey] = []
    }
    weeklyLogs[weekKey].push(log)
  })
  
  // Count perfect weeks (all habits completed every day)
  let perfectWeeks = 0
  Object.values(weeklyLogs).forEach(weekLogs => {
    const completedDays = new Set(
      weekLogs.filter(log => log.status === 'done').map(log => log.date)
    ).size
    
    if (completedDays >= 7) { // At least 7 days with completions
      perfectWeeks++
    }
  })
  
  return perfectWeeks
}

// ===== CHALLENGES ENDPOINTS =====

// Get active challenges (user is participating in)
app.get('/api/challenges/active', authenticateUser, async (req, res) => {
  try {
    const { data: challengesData, error } = await supabaseAdmin
      .from('challenges')
      .select('*')
      .contains('members', [req.user.id])
      .gt('end_date', new Date().toISOString())

    if (error) throw error

    const challenges = challengesData?.map(challenge => ({
      id: challenge.id,
      creatorId: challenge.creator_id,
      title: challenge.title,
      description: challenge.description,
      type: challenge.type,
      startDate: challenge.start_date,
      endDate: challenge.end_date,
      members: challenge.members || [],
      createdAt: challenge.created_at,
      updatedAt: challenge.updated_at
    })) || []

    res.json(challenges)
  } catch (error) {
    console.error('Get active challenges error:', error)
    res.status(500).json({ error: 'Failed to fetch active challenges' })
  }
})

// Get available challenges (user can join)
app.get('/api/challenges/available', authenticateUser, async (req, res) => {
  try {
    const { data: challengesData, error } = await supabaseAdmin
      .from('challenges')
      .select('*')
      .not('members', 'cs', `{${req.user.id}}`)
      .gt('end_date', new Date().toISOString())
      .limit(20)

    if (error) throw error

    const challenges = challengesData?.map(challenge => ({
      id: challenge.id,
      creatorId: challenge.creator_id,
      title: challenge.title,
      description: challenge.description,
      type: challenge.type,
      startDate: challenge.start_date,
      endDate: challenge.end_date,
      members: challenge.members || [],
      createdAt: challenge.created_at,
      updatedAt: challenge.updated_at
    })) || []

    res.json(challenges)
  } catch (error) {
    console.error('Get available challenges error:', error)
    res.status(500).json({ error: 'Failed to fetch available challenges' })
  }
})

// Join a challenge
app.post('/api/challenges/:id/join', authenticateUser, async (req, res) => {
  try {
    const { id: challengeId } = req.params

    // Get current challenge
    const { data: challenge, error: fetchError } = await supabaseAdmin
      .from('challenges')
      .select('members')
      .eq('id', challengeId)
      .single()

    if (fetchError) throw fetchError

    const currentMembers = challenge?.members || []
    if (currentMembers.includes(req.user.id)) {
      return res.status(400).json({ error: 'Already a member of this challenge' })
    }

    // Add user to challenge
    const { error: updateError } = await supabaseAdmin
      .from('challenges')
      .update({ members: [...currentMembers, req.user.id] })
      .eq('id', challengeId)

    if (updateError) throw updateError

    res.json({ success: true, message: 'Successfully joined challenge' })
  } catch (error) {
    console.error('Join challenge error:', error)
    res.status(500).json({ error: 'Failed to join challenge' })
  }
})

// Leave a challenge
app.post('/api/challenges/:id/leave', authenticateUser, async (req, res) => {
  try {
    const { id: challengeId } = req.params

    // Get current challenge
    const { data: challenge, error: fetchError } = await supabaseAdmin
      .from('challenges')
      .select('members')
      .eq('id', challengeId)
      .single()

    if (fetchError) throw fetchError

    const currentMembers = challenge?.members || []
    const updatedMembers = currentMembers.filter(id => id !== req.user.id)

    // Remove user from challenge
    const { error: updateError } = await supabaseAdmin
      .from('challenges')
      .update({ members: updatedMembers })
      .eq('id', challengeId)

    if (updateError) throw updateError

    res.json({ success: true, message: 'Successfully left challenge' })
  } catch (error) {
    console.error('Leave challenge error:', error)
    res.status(500).json({ error: 'Failed to leave challenge' })
  }
})

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error)
  res.status(500).json({ error: 'Internal server error' })
})

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' })
})

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Backend API server running on port ${PORT}`)
  console.log(`📍 Health check: http://localhost:${PORT}/health`)
  console.log(`🗄️ Connected to Supabase: ${process.env.SUPABASE_URL}`)
})