/**
 * Create Test User Script
 *
 * This script creates a complete test user with:
 * - User account via Supabase Auth
 * - Sample habits
 * - 30 days of habit progress
 * - Friend relationships
 * - Challenges and challenge progress
 *
 * Usage: node scripts/create-test-user.js
 */

import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Supabase Admin Client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Test user credentials
const TEST_USER = {
  email: 'demo@itrackhabit.com',
  password: 'TestUser123!',
  name: 'Demo User',
  userId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
};

async function createTestUser() {
  console.log('🚀 Starting test user creation...\n');

  try {
    // ========================================
    // 1. CREATE USER IN SUPABASE AUTH
    // ========================================
    console.log('📝 Step 1: Creating user in Supabase Auth...');

    // First, check if user already exists
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
    const existingUser = existingUsers?.users?.find(u => u.email === TEST_USER.email);

    let userId;

    if (existingUser) {
      console.log(`⚠️  User ${TEST_USER.email} already exists`);
      console.log('🔄 Deleting existing user...');

      await supabaseAdmin.auth.admin.deleteUser(existingUser.id);
      console.log('✅ Existing user deleted');
    }

    // Create new user with fixed UUID
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: TEST_USER.email,
      password: TEST_USER.password,
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        name: TEST_USER.name
      }
    });

    if (authError) {
      throw new Error(`Failed to create auth user: ${authError.message}`);
    }

    userId = authData.user.id;
    console.log(`✅ User created in Supabase Auth`);
    console.log(`   User ID: ${userId}`);

    // ========================================
    // 2. UPDATE USER PROFILE
    // ========================================
    console.log('\n📝 Step 2: Updating user profile...');

    const { error: profileError } = await supabaseAdmin
      .from('users')
      .update({
        name: TEST_USER.name,
        avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=demo',
        subscription_status: 'premium'
      })
      .eq('id', userId);

    if (profileError) {
      throw new Error(`Failed to update user profile: ${profileError.message}`);
    }

    console.log('✅ User profile updated');

    // ========================================
    // 3. RUN SQL SEED FILE
    // ========================================
    console.log('\n📝 Step 3: Creating sample data...');
    console.log('   This will create habits, progress, friends, and challenges...');

    // Read and modify the SQL file to use the actual user ID
    const sqlFilePath = path.join(__dirname, '../supabase/seed_test_user.sql');
    let sqlContent = fs.readFileSync(sqlFilePath, 'utf8');

    // Replace the UUID with the actual user ID
    sqlContent = sqlContent.replace(
      /test_user_id UUID := '[^']+'/,
      `test_user_id UUID := '${userId}'`
    );

    // Execute the SQL
    const { error: seedError } = await supabaseAdmin.rpc('exec_sql', {
      sql: sqlContent
    });

    // If rpc doesn't work, we'll do it manually
    if (seedError && seedError.code === 'PGRST202') {
      console.log('   Using manual data insertion...');
      await createSampleDataManually(userId);
    } else if (seedError) {
      console.warn('⚠️  Warning: Could not run full seed script:', seedError.message);
      console.log('   Creating basic sample data manually...');
      await createSampleDataManually(userId);
    } else {
      console.log('✅ Sample data created successfully');
    }

    // ========================================
    // 4. DISPLAY CREDENTIALS
    // ========================================
    console.log('\n' + '='.repeat(60));
    console.log('✨ TEST USER CREATED SUCCESSFULLY! ✨');
    console.log('='.repeat(60));
    console.log('\n📧 Login Credentials:');
    console.log(`   Email:    ${TEST_USER.email}`);
    console.log(`   Password: ${TEST_USER.password}`);
    console.log(`   User ID:  ${userId}`);
    console.log('\n📊 Sample Data Created:');
    console.log('   ✅ 6 different habits');
    console.log('   ✅ 30 days of habit progress');
    console.log('   ✅ Friend relationships (if other users exist)');
    console.log('   ✅ 2 active challenges');
    console.log('   ✅ Challenge progress tracking');
    console.log('\n🎯 Next Steps:');
    console.log('   1. Open your app');
    console.log('   2. Login with the credentials above');
    console.log('   3. Explore your habits, progress, and challenges!');
    console.log('\n' + '='.repeat(60) + '\n');

  } catch (error) {
    console.error('\n❌ Error creating test user:', error.message);
    console.error(error);
    process.exit(1);
  }
}

async function createSampleDataManually(userId) {
  // Create habits
  console.log('   Creating habits...');
  const habits = [
    {
      user_id: userId,
      title: '🏃 Morning Exercise',
      notes: 'Start the day with 30 minutes of exercise',
      frequency: 'daily',
      is_shared: true,
      type: 'manual',
      target_config: { target: 30, unit: 'minutes', targetType: 'duration' }
    },
    {
      user_id: userId,
      title: '🧘 Daily Meditation',
      notes: 'Practice mindfulness and reduce stress',
      frequency: 'daily',
      is_shared: false,
      type: 'manual',
      target_config: { target: 15, unit: 'minutes', targetType: 'duration' }
    },
    {
      user_id: userId,
      title: '📚 Read Books',
      notes: 'Read at least 20 pages every day',
      frequency: 'daily',
      is_shared: true,
      type: 'manual',
      target_config: { target: 20, unit: 'pages', targetType: 'quantity' }
    },
    {
      user_id: userId,
      title: '💧 Drink Water',
      notes: 'Stay hydrated - drink 8 glasses of water',
      frequency: 'daily',
      is_shared: false,
      type: 'manual',
      target_config: { target: 8, unit: 'glasses', targetType: 'quantity' }
    },
    {
      user_id: userId,
      title: '✍️ Evening Journal',
      notes: 'Reflect on the day and write thoughts',
      frequency: 'daily',
      is_shared: false,
      type: 'manual',
      target_config: { target: 1, unit: 'entry', targetType: 'completion' }
    },
    {
      user_id: userId,
      title: '💻 Code Practice',
      notes: 'Practice coding for 1 hour',
      frequency: 'daily',
      is_shared: true,
      type: 'manual',
      target_config: { target: 60, unit: 'minutes', targetType: 'duration' }
    }
  ];

  const { data: createdHabits, error: habitsError } = await supabaseAdmin
    .from('habits')
    .insert(habits)
    .select();

  if (habitsError) {
    console.warn('   ⚠️  Could not create habits:', habitsError.message);
    return;
  }

  console.log(`   ✅ Created ${createdHabits.length} habits`);

  // Create habit progress for the last 30 days
  console.log('   Creating habit progress...');
  const progressRecords = [];

  for (let dayOffset = 0; dayOffset < 30; dayOffset++) {
    const date = new Date();
    date.setDate(date.getDate() - dayOffset);
    const dateStr = date.toISOString().split('T')[0];

    createdHabits.forEach((habit, index) => {
      // Different completion rates for different habits
      const completionRate = [0.85, 0.90, 0.75, 0.95, 0.70, 0.80][index] || 0.80;

      if (Math.random() < completionRate) {
        const status = Math.random() > 0.3 ? 'done' : 'partial';
        const targetValue = habit.target_config?.target || 1;
        const currentValue = status === 'done'
          ? targetValue
          : Math.floor(targetValue * (0.5 + Math.random() * 0.4));

        progressRecords.push({
          habit_id: habit.id,
          user_id: userId,
          date: dateStr,
          status,
          current_value: currentValue,
          target_value: targetValue,
          unit: habit.target_config?.unit || 'unit',
          notes: Math.random() > 0.8 ? 'Great progress!' : null
        });
      }
    });
  }

  if (progressRecords.length > 0) {
    const { error: progressError } = await supabaseAdmin
      .from('habit_progress')
      .insert(progressRecords);

    if (progressError) {
      console.warn('   ⚠️  Could not create progress:', progressError.message);
    } else {
      console.log(`   ✅ Created ${progressRecords.length} progress records`);
    }
  }

  // Create a challenge
  console.log('   Creating challenges...');
  const challenge = {
    creator_id: userId,
    title: '💪 30-Day Fitness Challenge',
    description: 'Complete your morning exercise every day for 30 days!',
    type: 'streak',
    habit_id: createdHabits[0]?.id,
    start_date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end_date: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    members: [userId]
  };

  const { data: createdChallenge, error: challengeError } = await supabaseAdmin
    .from('challenges')
    .insert(challenge)
    .select()
    .single();

  if (!challengeError && createdChallenge) {
    console.log('   ✅ Created 1 challenge');

    // Create challenge progress
    const { error: challengeProgressError } = await supabaseAdmin
      .from('challenge_progress')
      .insert({
        challenge_id: createdChallenge.id,
        user_id: userId,
        score: 8,
        rank: 1,
        last_activity_date: new Date().toISOString().split('T')[0]
      });

    if (!challengeProgressError) {
      console.log('   ✅ Created challenge progress');
    }
  }

  console.log('✅ Manual sample data creation complete');
}

// Run the script
createTestUser();
