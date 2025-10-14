-- Add user_id column to habit_progress table
-- This migration adds the user_id column that was missing from the initial schema

-- Add user_id column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'habit_progress'
    AND column_name = 'user_id'
  ) THEN
    -- Add the column (nullable first)
    ALTER TABLE public.habit_progress
    ADD COLUMN user_id UUID REFERENCES public.users(id) ON DELETE CASCADE;

    -- Populate user_id from habits table for existing records
    UPDATE public.habit_progress hp
    SET user_id = h.user_id
    FROM public.habits h
    WHERE hp.habit_id = h.id
    AND hp.user_id IS NULL;

    -- Make it NOT NULL after populating
    ALTER TABLE public.habit_progress
    ALTER COLUMN user_id SET NOT NULL;

    -- Drop old unique constraint if it exists
    ALTER TABLE public.habit_progress
    DROP CONSTRAINT IF EXISTS habit_progress_habit_id_date_key;

    -- Add new unique constraint
    ALTER TABLE public.habit_progress
    ADD CONSTRAINT habit_progress_habit_id_user_id_date_key
    UNIQUE(habit_id, user_id, date);

    -- Create index for better performance
    CREATE INDEX IF NOT EXISTS idx_habit_progress_user_id
    ON public.habit_progress(user_id);

    -- Update RLS policies to use user_id
    DROP POLICY IF EXISTS "Users can view their own progress" ON public.habit_progress;
    DROP POLICY IF EXISTS "Users can create their own progress" ON public.habit_progress;
    DROP POLICY IF EXISTS "Users can update their own progress" ON public.habit_progress;
    DROP POLICY IF EXISTS "Users can delete their own progress" ON public.habit_progress;

    CREATE POLICY "Users can view their own progress" ON public.habit_progress
      FOR SELECT USING (auth.uid() = user_id);

    CREATE POLICY "Users can create their own progress" ON public.habit_progress
      FOR INSERT WITH CHECK (auth.uid() = user_id);

    CREATE POLICY "Users can update their own progress" ON public.habit_progress
      FOR UPDATE USING (auth.uid() = user_id);

    CREATE POLICY "Users can delete their own progress" ON public.habit_progress
      FOR DELETE USING (auth.uid() = user_id);

    RAISE NOTICE '✅ user_id column added successfully to habit_progress table';
  ELSE
    RAISE NOTICE '⚠️  user_id column already exists in habit_progress table';
  END IF;
END $$;
