/**
 * Apply Migration - Add user_id to habit_progress
 *
 * This script directly applies the migration using Supabase connection
 */

import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();

const { Client } = pg;

// Parse DATABASE_URL from .env
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('❌ DATABASE_URL not found in .env file');
  process.exit(1);
}

async function applyMigration() {
  console.log('🔧 Applying migration to add user_id column...\n');

  // We need the actual password - let's use Supabase Admin API instead
  const { createClient } = await import('@supabase/supabase-js');

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing Supabase credentials');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  console.log('📋 Migration SQL:\n');
  console.log('='.repeat(70));
  console.log(`
-- Add user_id column to habit_progress table
ALTER TABLE public.habit_progress
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.users(id) ON DELETE CASCADE;

-- Populate user_id from habits table for existing records
UPDATE public.habit_progress hp
SET user_id = h.user_id
FROM public.habits h
WHERE hp.habit_id = h.id
AND hp.user_id IS NULL;

-- Make it NOT NULL (this will fail if we just added it, so we'll do this separately)
-- ALTER TABLE public.habit_progress ALTER COLUMN user_id SET NOT NULL;

-- Drop old unique constraint if it exists
ALTER TABLE public.habit_progress
DROP CONSTRAINT IF EXISTS habit_progress_habit_id_date_key;

-- Add new unique constraint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'habit_progress_habit_id_user_id_date_key'
  ) THEN
    ALTER TABLE public.habit_progress
    ADD CONSTRAINT habit_progress_habit_id_user_id_date_key
    UNIQUE(habit_id, user_id, date);
  END IF;
END $$;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_habit_progress_user_id
ON public.habit_progress(user_id);
  `.trim());
  console.log('='.repeat(70));

  console.log('\n\n❗ IMPORTANT: You need to run this SQL manually in Supabase Dashboard');
  console.log('\n📍 Steps to apply:');
  console.log('   1. Go to: https://app.supabase.com/project/ymfeahvfdxwcgwfplglo/sql');
  console.log('   2. Copy the SQL above');
  console.log('   3. Paste it into the SQL Editor');
  console.log('   4. Click "Run"');
  console.log('   5. You should see "Success. No rows returned"');
  console.log('\n   Then run: node scripts/verify-test-user.js');
  console.log('   This will add 30 days of progress data\n');
}

applyMigration();
