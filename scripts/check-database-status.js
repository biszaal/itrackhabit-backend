/**
 * Check Database Status
 * Verifies if migration was applied and data exists
 */

import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

const TEST_EMAIL = 'demo@itrackhabit.com';

async function checkDatabaseStatus() {
  console.log('🔍 Checking database status...\n');

  try {
    // 1. Check if user exists
    console.log('1️⃣ Checking user...');
    const { data: user, error: userError } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('email', TEST_EMAIL)
      .single();

    if (userError || !user) {
      console.error('❌ User not found!');
      return;
    }

    console.log('✅ User found:', user.email);
    console.log('   User ID:', user.id);

    // 2. Check if user_id column exists in habit_progress
    console.log('\n2️⃣ Checking habit_progress schema...');
    const { data: columns, error: columnsError } = await supabaseAdmin
      .rpc('exec_sql', {
        sql: `
          SELECT column_name, data_type, is_nullable
          FROM information_schema.columns
          WHERE table_schema = 'public'
          AND table_name = 'habit_progress'
          ORDER BY ordinal_position;
        `
      });

    if (!columnsError && columns) {
      console.log('✅ habit_progress columns:');
      columns.forEach(col => {
        console.log(`   - ${col.column_name} (${col.data_type})`);
      });
    } else {
      // Alternative check - try to query with user_id
      const { error: testError } = await supabaseAdmin
        .from('habit_progress')
        .select('user_id')
        .limit(1);

      if (testError && testError.message.includes('user_id')) {
        console.error('❌ user_id column does NOT exist in habit_progress table!');
        console.error('   Migration has NOT been applied.');
        console.log('\n⚠️  YOU MUST RUN THE SQL MIGRATION IN SUPABASE DASHBOARD!');
        console.log('   See: COMPLETE_FIX_GUIDE.md Step 1');
        return;
      } else {
        console.log('✅ user_id column exists (verified via query)');
      }
    }

    // 3. Check habits count
    console.log('\n3️⃣ Checking habits...');
    const { data: habits, error: habitsError } = await supabaseAdmin
      .from('habits')
      .select('id, title')
      .eq('user_id', user.id);

    if (habitsError) {
      console.error('❌ Error fetching habits:', habitsError.message);
      return;
    }

    console.log(`✅ Found ${habits.length} habits:`);
    habits.forEach(h => console.log(`   - ${h.title}`));

    // 4. Check progress count - THIS IS THE KEY TEST
    console.log('\n4️⃣ Checking habit progress...');

    // Try with user_id first
    const { data: progressWithUser, error: progressWithUserError } = await supabaseAdmin
      .from('habit_progress')
      .select('*')
      .eq('user_id', user.id);

    if (progressWithUserError) {
      console.error('❌ Error querying with user_id:', progressWithUserError.message);
      console.log('\n⚠️  THE MIGRATION HAS NOT BEEN APPLIED!');
      console.log('   You MUST run the SQL in Supabase Dashboard.');
      console.log('   See: COMPLETE_FIX_GUIDE.md Step 1');
      return;
    }

    console.log(`✅ Found ${progressWithUser.length} progress entries for user`);

    if (progressWithUser.length === 0) {
      console.log('\n⚠️  No progress data found!');
      console.log('   Run: node scripts/verify-test-user.js');
      console.log('   This will create ~140 progress entries.');
    } else {
      // Show sample data
      console.log('\n📊 Sample progress entries:');
      progressWithUser.slice(0, 5).forEach(p => {
        console.log(`   ${p.date}: ${p.status} (habit_id: ${p.habit_id.substring(0, 8)}...)`);
      });

      // Group by habit
      console.log('\n📈 Progress by habit:');
      const habitMap = new Map();
      progressWithUser.forEach(p => {
        const count = habitMap.get(p.habit_id) || 0;
        habitMap.set(p.habit_id, count + 1);
      });

      habits.forEach(h => {
        const count = habitMap.get(h.id) || 0;
        console.log(`   ${h.title}: ${count} entries`);
      });
    }

    // 5. Check if frontend can access data
    console.log('\n5️⃣ Testing API endpoint simulation...');
    const { data: apiTest, error: apiTestError } = await supabaseAdmin
      .from('habit_progress')
      .select('*')
      .eq('habit_id', habits[0]?.id)
      .eq('user_id', user.id)
      .order('date', { ascending: false })
      .limit(5);

    if (apiTestError) {
      console.error('❌ API simulation failed:', apiTestError.message);
    } else {
      console.log(`✅ API simulation successful - returned ${apiTest.length} entries`);
    }

    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('📋 SUMMARY');
    console.log('='.repeat(60));
    console.log(`✅ User: ${user.email}`);
    console.log(`✅ Habits: ${habits.length}`);
    console.log(`${progressWithUser.length > 0 ? '✅' : '❌'} Progress entries: ${progressWithUser.length}`);

    if (progressWithUser.length === 0) {
      console.log('\n⚠️  ACTION REQUIRED:');
      console.log('   Run: node scripts/verify-test-user.js');
    } else {
      console.log('\n✅ Database looks good!');
      console.log('   If frontend still shows no progress, check:');
      console.log('   1. Frontend is restarted');
      console.log('   2. User is logged in');
      console.log('   3. Auth token is stored');
      console.log('   4. Backend is running');
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error);
  }
}

checkDatabaseStatus();
