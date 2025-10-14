#!/usr/bin/env node

/**
 * Script to check for duplicate habits in the database
 * This script identifies habits that have the same title and user_id
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing required environment variables:');
  console.error('   SUPABASE_URL:', !!supabaseUrl);
  console.error('   SUPABASE_SERVICE_ROLE_KEY:', !!supabaseServiceKey);
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkDuplicateHabits() {
  console.log('🔍 Checking for duplicate habits...\n');

  try {
    // Get all habits with their user information
    const { data: habits, error } = await supabase
      .from('habits')
      .select(`
        id,
        user_id,
        title,
        created_at,
        deleted_at,
        users!inner(name, email)
      `)
      .is('deleted_at', null)
      .order('user_id, title, created_at');

    if (error) {
      console.error('❌ Error fetching habits:', error);
      return;
    }

    console.log(`📊 Total habits found: ${habits.length}`);

    // Group habits by user_id and title to find duplicates
    const habitGroups = new Map();
    
    for (const habit of habits) {
      const key = `${habit.user_id}-${habit.title.toLowerCase().trim()}`;
      
      if (!habitGroups.has(key)) {
        habitGroups.set(key, []);
      }
      habitGroups.get(key).push(habit);
    }

    // Find groups with more than one habit (duplicates)
    const duplicateGroups = Array.from(habitGroups.entries())
      .filter(([key, habits]) => habits.length > 1);

    if (duplicateGroups.length === 0) {
      console.log('✅ No duplicate habits found!');
      return;
    }

    console.log(`⚠️  Found ${duplicateGroups.length} duplicate habit groups:\n`);

    let totalDuplicates = 0;
    
    for (const [key, duplicateHabits] of duplicateGroups) {
      const [userId, title] = key.split('-', 2);
      const user = duplicateHabits[0].users;
      
      console.log(`👤 User: ${user.name} (${user.email})`);
      console.log(`📝 Habit: "${title}"`);
      console.log(`🔢 Duplicates: ${duplicateHabits.length}`);
      
      // Show details of each duplicate
      duplicateHabits.forEach((habit, index) => {
        const isOldest = index === 0;
        const isNewest = index === duplicateHabits.length - 1;
        const status = isOldest ? 'OLDEST (keep)' : isNewest ? 'NEWEST' : 'DUPLICATE';
        
        console.log(`   ${index + 1}. ID: ${habit.id} | Created: ${habit.created_at} | ${status}`);
      });
      
      totalDuplicates += duplicateHabits.length - 1; // -1 because we keep the oldest
      console.log('');
    }

    console.log(`📈 Summary:`);
    console.log(`   - Duplicate groups: ${duplicateGroups.length}`);
    console.log(`   - Total duplicate habits: ${totalDuplicates}`);
    console.log(`   - Habits to keep: ${duplicateGroups.length}`);
    console.log(`   - Habits to remove: ${totalDuplicates}`);

    // Ask if user wants to see the removal plan
    console.log('\n💡 To fix these duplicates, run:');
    console.log('   npm run fix-duplicates');
    console.log('\n   This will keep the oldest habit in each group and remove the rest.');

  } catch (error) {
    console.error('❌ Error checking duplicates:', error);
  }
}

// Run the check
checkDuplicateHabits();
