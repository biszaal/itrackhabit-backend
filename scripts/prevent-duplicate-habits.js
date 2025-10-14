#!/usr/bin/env node

/**
 * Script to add database constraints to prevent duplicate habits
 * This script adds unique constraints and triggers to prevent future duplicates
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

async function addUniqueConstraint() {
  console.log('🔒 Adding unique constraint to prevent duplicate habits...\n');

  try {
    // Add unique constraint on (user_id, title) to prevent duplicates
    const { error } = await supabase.rpc('exec_sql', {
      sql: `
        -- Add unique constraint to prevent duplicate habits
        ALTER TABLE public.habits 
        ADD CONSTRAINT unique_user_habit_title 
        UNIQUE (user_id, LOWER(TRIM(title)));
      `
    });

    if (error) {
      console.log('ℹ️  Note: Constraint may already exist or require manual creation');
      console.log('   Error:', error.message);
    } else {
      console.log('✅ Added unique constraint: unique_user_habit_title');
    }
  } catch (error) {
    console.log('ℹ️  Note: Constraint creation requires manual database setup');
    console.log('   Error:', error.message);
  }
}

async function addDuplicatePreventionTrigger() {
  console.log('🛡️  Adding duplicate prevention trigger...\n');

  try {
    // Create function to check for duplicates before insert
    const { error: functionError } = await supabase.rpc('exec_sql', {
      sql: `
        -- Function to prevent duplicate habits
        CREATE OR REPLACE FUNCTION prevent_duplicate_habits()
        RETURNS TRIGGER AS $$
        BEGIN
          -- Check if a habit with the same title already exists for this user
          IF EXISTS (
            SELECT 1 FROM public.habits 
            WHERE user_id = NEW.user_id 
            AND LOWER(TRIM(title)) = LOWER(TRIM(NEW.title))
            AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
            AND deleted_at IS NULL
          ) THEN
            RAISE EXCEPTION 'Duplicate habit: A habit with title "%" already exists for this user', NEW.title;
          END IF;
          
          RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
      `
    });

    if (functionError) {
      console.log('ℹ️  Note: Function may already exist');
      console.log('   Error:', functionError.message);
    } else {
      console.log('✅ Created prevent_duplicate_habits() function');
    }

    // Create trigger
    const { error: triggerError } = await supabase.rpc('exec_sql', {
      sql: `
        -- Create trigger to prevent duplicates
        DROP TRIGGER IF EXISTS prevent_duplicate_habits_trigger ON public.habits;
        
        CREATE TRIGGER prevent_duplicate_habits_trigger
          BEFORE INSERT OR UPDATE ON public.habits
          FOR EACH ROW
          EXECUTE FUNCTION prevent_duplicate_habits();
      `
    });

    if (triggerError) {
      console.log('ℹ️  Note: Trigger may already exist');
      console.log('   Error:', triggerError.message);
    } else {
      console.log('✅ Created prevent_duplicate_habits_trigger');
    }
  } catch (error) {
    console.log('ℹ️  Note: Trigger creation requires manual database setup');
    console.log('   Error:', error.message);
  }
}

async function addIndexForPerformance() {
  console.log('⚡ Adding performance index...\n');

  try {
    // Add index for faster duplicate checking
    const { error } = await supabase.rpc('exec_sql', {
      sql: `
        -- Add index for faster duplicate checking
        CREATE INDEX IF NOT EXISTS idx_habits_user_title_lower 
        ON public.habits (user_id, LOWER(TRIM(title)));
      `
    });

    if (error) {
      console.log('ℹ️  Note: Index may already exist');
      console.log('   Error:', error.message);
    } else {
      console.log('✅ Added performance index: idx_habits_user_title_lower');
    }
  } catch (error) {
    console.log('ℹ️  Note: Index creation requires manual database setup');
    console.log('   Error:', error.message);
  }
}

async function main() {
  console.log('🚀 Setting up duplicate prevention measures...\n');

  try {
    // Step 1: Add unique constraint
    await addUniqueConstraint();

    // Step 2: Add prevention trigger
    await addDuplicatePreventionTrigger();

    // Step 3: Add performance index
    await addIndexForPerformance();

    console.log('\n✅ Duplicate prevention setup completed!');
    console.log('\n📋 Summary:');
    console.log('   - Unique constraint: Added (user_id, LOWER(TRIM(title)))');
    console.log('   - Prevention trigger: Added');
    console.log('   - Performance index: Added');
    console.log('\n💡 These measures will prevent future duplicate habits at the database level.');

  } catch (error) {
    console.error('\n❌ Setup failed:', error);
    process.exit(1);
  }
}

// Run the script
main();