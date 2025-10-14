/**
 * Verify Test User Data
 *
 * This script checks what data exists for the test user
 * and adds missing habit progress if needed
 */

import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

const TEST_EMAIL = 'demo@itrackhabit.com';

async function verifyAndFixTestUser() {
  console.log('🔍 Verifying test user data...\n');

  try {
    // Get user
    const { data: user, error: userError } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('email', TEST_EMAIL)
      .single();

    if (userError || !user) {
      console.error('❌ User not found. Please run create-test-user.js first');
      return;
    }

    console.log('✅ User found:');
    console.log(`   ID: ${user.id}`);
    console.log(`   Name: ${user.name}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Subscription: ${user.subscription_status}\n`);

    // Get habits
    const { data: habits, error: habitsError } = await supabaseAdmin
      .from('habits')
      .select('*')
      .eq('user_id', user.id);

    if (habitsError) {
      console.error('❌ Error fetching habits:', habitsError.message);
      return;
    }

    console.log(`✅ Habits: ${habits.length} found`);
    habits.forEach(h => console.log(`   - ${h.title}`));
    console.log();

    // Get habit progress
    const { data: progress, error: progressError } = await supabaseAdmin
      .from('habit_progress')
      .select('*')
      .eq('user_id', user.id);

    if (progressError) {
      console.error('❌ Error fetching progress:', progressError.message);
      return;
    }

    console.log(`📊 Habit Progress: ${progress.length} entries found\n`);

    // If no progress exists, create it
    if (progress.length === 0 && habits.length > 0) {
      console.log('⚠️  No progress data found. Creating sample progress...\n');
      await createHabitProgress(user.id, habits);
    } else if (progress.length < 50) {
      console.log('⚠️  Limited progress data found. Adding more...\n');
      await createHabitProgress(user.id, habits);
    } else {
      console.log('✅ Sufficient progress data exists');
    }

    // Get friends
    const { data: friends, error: friendsError } = await supabaseAdmin
      .from('friends')
      .select('*')
      .or(`user_id.eq.${user.id},friend_user_id.eq.${user.id}`);

    if (!friendsError) {
      console.log(`\n👥 Friends: ${friends.length} found`);
    }

    // Get challenges
    const { data: challenges, error: challengesError } = await supabaseAdmin
      .from('challenges')
      .select('*')
      .eq('creator_id', user.id);

    if (!challengesError) {
      console.log(`🏆 Challenges: ${challenges.length} found`);
      challenges.forEach(c => console.log(`   - ${c.title}`));
    }

    // Get challenge progress
    const { data: challengeProgress, error: challengeProgressError } = await supabaseAdmin
      .from('challenge_progress')
      .select('*')
      .eq('user_id', user.id);

    if (!challengeProgressError) {
      console.log(`\n📈 Challenge Progress: ${challengeProgress.length} entries found`);
    }

    console.log('\n' + '='.repeat(60));
    console.log('✨ VERIFICATION COMPLETE ✨');
    console.log('='.repeat(60));
    console.log('\n📧 Login Credentials:');
    console.log(`   Email:    ${TEST_EMAIL}`);
    console.log(`   Password: TestUser123!`);
    console.log('\n🎯 You can now login to the app with these credentials!');
    console.log('='.repeat(60) + '\n');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
  }
}

async function createHabitProgress(userId, habits) {
  const progressRecords = [];

  for (const habit of habits) {
    // Create 30 days of progress
    for (let dayOffset = 0; dayOffset < 30; dayOffset++) {
      const date = new Date();
      date.setDate(date.getDate() - dayOffset);
      const dateStr = date.toISOString().split('T')[0];

      // Different completion rates
      const completionRate = Math.random();

      if (completionRate < 0.8) { // 80% completion rate
        const status = completionRate > 0.6 ? 'done' : (completionRate > 0.3 ? 'partial' : 'skip');
        const targetValue = habit.target_config?.target || 1;
        const currentValue = status === 'done'
          ? targetValue
          : Math.floor(targetValue * (0.3 + Math.random() * 0.5));

        progressRecords.push({
          habit_id: habit.id,
          user_id: userId,
          date: dateStr,
          status,
          current_value: currentValue,
          target_value: targetValue,
          unit: habit.target_config?.unit || 'unit',
          notes: Math.random() > 0.85 ? 'Great progress today!' : null
        });
      }
    }
  }

  if (progressRecords.length > 0) {
    console.log(`   Creating ${progressRecords.length} progress entries...`);

    // Insert in smaller batches to avoid issues
    const batchSize = 50;
    for (let i = 0; i < progressRecords.length; i += batchSize) {
      const batch = progressRecords.slice(i, i + batchSize);

      const { error } = await supabaseAdmin
        .from('habit_progress')
        .upsert(batch, {
          onConflict: 'habit_id,user_id,date',
          ignoreDuplicates: true
        });

      if (error) {
        console.error(`   ⚠️  Batch ${Math.floor(i/batchSize) + 1} failed:`, error.message);
      } else {
        console.log(`   ✅ Batch ${Math.floor(i/batchSize) + 1} inserted`);
      }
    }
  }
}

verifyAndFixTestUser();
