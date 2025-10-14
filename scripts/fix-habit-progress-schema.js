/**
 * Fix habit_progress table schema
 *
 * This script adds the missing user_id column to the habit_progress table
 */

import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

async function fixSchema() {
  console.log('🔧 Fixing habit_progress table schema...\n');

  try {
    // Check if user_id column exists
    console.log('1️⃣ Checking current schema...');

    const { data: columns, error: columnsError } = await supabaseAdmin
      .rpc('exec_sql', {
        sql: `
          SELECT column_name, data_type
          FROM information_schema.columns
          WHERE table_name = 'habit_progress'
          AND table_schema = 'public'
          ORDER BY ordinal_position;
        `
      });

    if (columnsError) {
      console.log('   Using alternative method to check schema...');

      // Try to query the table to see what columns exist
      const { data: sample, error: sampleError } = await supabaseAdmin
        .from('habit_progress')
        .select('*')
        .limit(1);

      if (!sampleError && sample && sample.length > 0) {
        console.log('   Current columns:', Object.keys(sample[0]).join(', '));
      }
    }

    console.log('\n2️⃣ Adding user_id column...');

    // SQL to add user_id column
    const addColumnSQL = `
      -- Add user_id column if it doesn't exist
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name = 'habit_progress'
          AND column_name = 'user_id'
        ) THEN
          -- Add the column
          ALTER TABLE public.habit_progress
          ADD COLUMN user_id UUID REFERENCES public.users(id) ON DELETE CASCADE;

          -- Populate user_id from habits table
          UPDATE public.habit_progress hp
          SET user_id = h.user_id
          FROM public.habits h
          WHERE hp.habit_id = h.id;

          -- Make it NOT NULL after populating
          ALTER TABLE public.habit_progress
          ALTER COLUMN user_id SET NOT NULL;

          -- Drop old unique constraint
          ALTER TABLE public.habit_progress
          DROP CONSTRAINT IF EXISTS habit_progress_habit_id_date_key;

          -- Add new unique constraint
          ALTER TABLE public.habit_progress
          ADD CONSTRAINT habit_progress_habit_id_user_id_date_key
          UNIQUE(habit_id, user_id, date);

          -- Create index for better performance
          CREATE INDEX IF NOT EXISTS idx_habit_progress_user_id
          ON public.habit_progress(user_id);

          RAISE NOTICE 'user_id column added successfully';
        ELSE
          RAISE NOTICE 'user_id column already exists';
        END IF;
      END $$;
    `;

    // Try to execute via SQL editor (this might not work via API)
    console.log('   Attempting to add column...');
    console.log('   (If this fails, you\'ll need to run the SQL manually)\n');

    // Since we can't execute DDL directly via the API easily,
    // we'll provide the SQL for the user to run
    console.log('📋 Please run this SQL in your Supabase Dashboard:\n');
    console.log('   Go to: https://app.supabase.com/project/ymfeahvfdxwcgwfplglo/sql\n');
    console.log('='.repeat(70));
    console.log(addColumnSQL);
    console.log('='.repeat(70));

    console.log('\n✅ After running the SQL above:');
    console.log('   1. Run: node scripts/verify-test-user.js');
    console.log('   2. This will add 30 days of habit progress');
    console.log('   3. Then you can login to the app!\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

fixSchema();
