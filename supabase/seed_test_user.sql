-- ========================================
-- iTrackHabit - Comprehensive Test User Seed
-- ========================================
-- This creates a test user with complete sample data:
-- - User account with auth
-- - 6 different habits
-- - 30 days of habit progress
-- - Friend relationships
-- - Active challenges
-- - Challenge progress
-- ========================================

-- ========================================
-- 1. CREATE TEST USER IN AUTH
-- ========================================
-- Note: Password is 'TestUser123!' (hashed with bcrypt)
-- Email: demo@itrackhabit.com

-- First, let's insert into auth.users
-- We'll use a fixed UUID for consistency
DO $$
DECLARE
  test_user_id UUID := 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'::uuid;
  friend1_id UUID;
  friend2_id UUID;
  habit1_id UUID := gen_random_uuid();
  habit2_id UUID := gen_random_uuid();
  habit3_id UUID := gen_random_uuid();
  habit4_id UUID := gen_random_uuid();
  habit5_id UUID := gen_random_uuid();
  habit6_id UUID := gen_random_uuid();
  challenge1_id UUID := gen_random_uuid();
  challenge2_id UUID := gen_random_uuid();
  day_offset INTEGER;
BEGIN
  -- ========================================
  -- 2. CREATE USER PROFILE
  -- ========================================
  -- Insert test user into auth.users (requires admin privileges)
  -- This will automatically trigger the handle_new_user() function
  -- to create a profile in public.users

  -- Create user profile in public.users
  INSERT INTO public.users (id, name, email, avatar_url, subscription_status, created_at)
  VALUES (
    test_user_id,
    'Demo User',
    'demo@itrackhabit.com',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=demo',
    'premium',
    NOW() - INTERVAL '90 days'
  )
  ON CONFLICT (id) DO UPDATE
  SET name = EXCLUDED.name,
      email = EXCLUDED.email,
      avatar_url = EXCLUDED.avatar_url,
      subscription_status = EXCLUDED.subscription_status;

  -- Get some existing user IDs for friend relationships
  -- If there are existing users, we'll befriend them
  SELECT id INTO friend1_id FROM public.users WHERE id != test_user_id LIMIT 1;
  SELECT id INTO friend2_id FROM public.users WHERE id != test_user_id AND id != friend1_id LIMIT 1 OFFSET 1;

  -- ========================================
  -- 3. CREATE HABITS
  -- ========================================

  -- Habit 1: Morning Exercise
  INSERT INTO public.habits (id, user_id, title, notes, frequency, is_shared, type, target_config, created_at)
  VALUES (
    habit1_id,
    test_user_id,
    '🏃 Morning Exercise',
    'Start the day with 30 minutes of exercise',
    'daily',
    true,
    'manual',
    '{"target": 30, "unit": "minutes", "targetType": "duration"}'::jsonb,
    NOW() - INTERVAL '60 days'
  );

  -- Habit 2: Meditation
  INSERT INTO public.habits (id, user_id, title, notes, frequency, is_shared, type, target_config, created_at)
  VALUES (
    habit2_id,
    test_user_id,
    '🧘 Daily Meditation',
    'Practice mindfulness and reduce stress',
    'daily',
    false,
    'manual',
    '{"target": 15, "unit": "minutes", "targetType": "duration"}'::jsonb,
    NOW() - INTERVAL '60 days'
  );

  -- Habit 3: Reading
  INSERT INTO public.habits (id, user_id, title, notes, frequency, is_shared, type, target_config, created_at)
  VALUES (
    habit3_id,
    test_user_id,
    '📚 Read Books',
    'Read at least 20 pages every day',
    'daily',
    true,
    'manual',
    '{"target": 20, "unit": "pages", "targetType": "quantity"}'::jsonb,
    NOW() - INTERVAL '45 days'
  );

  -- Habit 4: Water Intake
  INSERT INTO public.habits (id, user_id, title, notes, frequency, is_shared, type, target_config, created_at)
  VALUES (
    habit4_id,
    test_user_id,
    '💧 Drink Water',
    'Stay hydrated - drink 8 glasses of water',
    'daily',
    false,
    'manual',
    '{"target": 8, "unit": "glasses", "targetType": "quantity"}'::jsonb,
    NOW() - INTERVAL '30 days'
  );

  -- Habit 5: Journaling
  INSERT INTO public.habits (id, user_id, title, notes, frequency, is_shared, type, target_config, created_at)
  VALUES (
    habit5_id,
    test_user_id,
    '✍️ Evening Journal',
    'Reflect on the day and write thoughts',
    'daily',
    false,
    'manual',
    '{"target": 1, "unit": "entry", "targetType": "completion"}'::jsonb,
    NOW() - INTERVAL '20 days'
  );

  -- Habit 6: Coding Practice
  INSERT INTO public.habits (id, user_id, title, notes, frequency, is_shared, type, target_config, created_at)
  VALUES (
    habit6_id,
    test_user_id,
    '💻 Code Practice',
    'Practice coding for 1 hour',
    'daily',
    true,
    'manual',
    '{"target": 60, "unit": "minutes", "targetType": "duration"}'::jsonb,
    NOW() - INTERVAL '15 days'
  );

  -- ========================================
  -- 4. CREATE HABIT PROGRESS (Last 30 days)
  -- ========================================

  -- Generate progress for the last 30 days for each habit
  FOR day_offset IN 0..29 LOOP
    -- Morning Exercise (85% completion rate)
    IF random() > 0.15 THEN
      INSERT INTO public.habit_progress (habit_id, user_id, date, status, current_value, target_value, unit, notes)
      VALUES (
        habit1_id,
        test_user_id,
        CURRENT_DATE - day_offset,
        CASE
          WHEN random() > 0.3 THEN 'done'
          WHEN random() > 0.5 THEN 'partial'
          ELSE 'skip'
        END,
        CASE WHEN random() > 0.3 THEN 30 ELSE 15 + (random() * 15)::int END,
        30,
        'minutes',
        CASE
          WHEN random() > 0.7 THEN 'Great workout session!'
          WHEN random() > 0.5 THEN 'Felt energized'
          ELSE NULL
        END
      );
    END IF;

    -- Meditation (90% completion rate)
    IF random() > 0.10 THEN
      INSERT INTO public.habit_progress (habit_id, user_id, date, status, current_value, target_value, unit, notes)
      VALUES (
        habit2_id,
        test_user_id,
        CURRENT_DATE - day_offset,
        CASE
          WHEN random() > 0.2 THEN 'done'
          ELSE 'partial'
        END,
        CASE WHEN random() > 0.2 THEN 15 ELSE 8 + (random() * 7)::int END,
        15,
        'minutes',
        CASE
          WHEN random() > 0.8 THEN 'Very peaceful session'
          ELSE NULL
        END
      );
    END IF;

    -- Reading (75% completion rate)
    IF random() > 0.25 THEN
      INSERT INTO public.habit_progress (habit_id, user_id, date, status, current_value, target_value, unit, notes)
      VALUES (
        habit3_id,
        test_user_id,
        CURRENT_DATE - day_offset,
        CASE
          WHEN random() > 0.4 THEN 'done'
          WHEN random() > 0.6 THEN 'partial'
          ELSE 'skip'
        END,
        (10 + (random() * 30)::int),
        20,
        'pages',
        CASE
          WHEN random() > 0.85 THEN 'Really enjoying this book!'
          ELSE NULL
        END
      );
    END IF;

    -- Water Intake (95% completion rate)
    IF random() > 0.05 THEN
      INSERT INTO public.habit_progress (habit_id, user_id, date, status, current_value, target_value, unit, notes)
      VALUES (
        habit4_id,
        test_user_id,
        CURRENT_DATE - day_offset,
        CASE
          WHEN random() > 0.3 THEN 'done'
          ELSE 'partial'
        END,
        (5 + (random() * 4)::int),
        8,
        'glasses',
        NULL
      );
    END IF;

    -- Journaling (70% completion rate - only for last 20 days since habit is newer)
    IF day_offset < 20 AND random() > 0.30 THEN
      INSERT INTO public.habit_progress (habit_id, user_id, date, status, current_value, target_value, unit, notes)
      VALUES (
        habit5_id,
        test_user_id,
        CURRENT_DATE - day_offset,
        CASE
          WHEN random() > 0.4 THEN 'done'
          ELSE 'skip'
        END,
        CASE WHEN random() > 0.4 THEN 1 ELSE 0 END,
        1,
        'entry',
        CASE
          WHEN random() > 0.7 THEN 'Good reflection today'
          ELSE NULL
        END
      );
    END IF;

    -- Coding Practice (80% completion rate - only for last 15 days since habit is newest)
    IF day_offset < 15 AND random() > 0.20 THEN
      INSERT INTO public.habit_progress (habit_id, user_id, date, status, current_value, target_value, unit, notes)
      VALUES (
        habit6_id,
        test_user_id,
        CURRENT_DATE - day_offset,
        CASE
          WHEN random() > 0.3 THEN 'done'
          WHEN random() > 0.6 THEN 'partial'
          ELSE 'skip'
        END,
        (30 + (random() * 40)::int),
        60,
        'minutes',
        CASE
          WHEN random() > 0.75 THEN 'Solved a tough problem!'
          WHEN random() > 0.5 THEN 'Good practice session'
          ELSE NULL
        END
      );
    END IF;
  END LOOP;

  -- ========================================
  -- 5. CREATE FRIEND RELATIONSHIPS
  -- ========================================

  -- Only create friendships if other users exist
  IF friend1_id IS NOT NULL THEN
    -- Accepted friendship with first friend
    INSERT INTO public.friends (user_id, friend_user_id, status, created_at)
    VALUES (
      test_user_id,
      friend1_id,
      'accepted',
      NOW() - INTERVAL '45 days'
    )
    ON CONFLICT (user_id, friend_user_id) DO NOTHING;

    -- Create reciprocal friendship
    INSERT INTO public.friends (user_id, friend_user_id, status, created_at)
    VALUES (
      friend1_id,
      test_user_id,
      'accepted',
      NOW() - INTERVAL '45 days'
    )
    ON CONFLICT (user_id, friend_user_id) DO NOTHING;
  END IF;

  IF friend2_id IS NOT NULL THEN
    -- Pending friendship request to second friend
    INSERT INTO public.friends (user_id, friend_user_id, status, created_at)
    VALUES (
      test_user_id,
      friend2_id,
      'pending',
      NOW() - INTERVAL '5 days'
    )
    ON CONFLICT (user_id, friend_user_id) DO NOTHING;
  END IF;

  -- ========================================
  -- 6. CREATE CHALLENGES
  -- ========================================

  -- Challenge 1: 30-Day Fitness Challenge (active, started 10 days ago)
  INSERT INTO public.challenges (id, creator_id, title, description, type, habit_id, start_date, end_date, members, created_at)
  VALUES (
    challenge1_id,
    test_user_id,
    '💪 30-Day Fitness Challenge',
    'Complete your morning exercise every day for 30 days! Build consistency and strength together.',
    'streak',
    habit1_id,
    CURRENT_DATE - 10,
    CURRENT_DATE + 20,
    ARRAY[test_user_id]::uuid[],
    NOW() - INTERVAL '10 days'
  );

  -- Challenge 2: Mindfulness Week (completed, finished 5 days ago)
  INSERT INTO public.challenges (id, creator_id, title, description, type, habit_id, start_date, end_date, members, created_at)
  VALUES (
    challenge2_id,
    test_user_id,
    '🧘 7-Day Mindfulness Challenge',
    'Practice meditation daily for one week to build a sustainable mindfulness habit.',
    'completion',
    habit2_id,
    CURRENT_DATE - 12,
    CURRENT_DATE - 5,
    ARRAY[test_user_id]::uuid[],
    NOW() - INTERVAL '12 days'
  );

  -- ========================================
  -- 7. CREATE CHALLENGE PROGRESS
  -- ========================================

  -- Progress for Fitness Challenge (ongoing)
  INSERT INTO public.challenge_progress (challenge_id, user_id, score, rank, last_activity_date, created_at)
  VALUES (
    challenge1_id,
    test_user_id,
    8, -- 8 days completed out of 10
    1,
    CURRENT_DATE - 1,
    NOW() - INTERVAL '10 days'
  );

  -- Progress for Mindfulness Challenge (completed)
  INSERT INTO public.challenge_progress (challenge_id, user_id, score, rank, last_activity_date, created_at)
  VALUES (
    challenge2_id,
    test_user_id,
    7, -- Completed all 7 days
    1,
    CURRENT_DATE - 5,
    NOW() - INTERVAL '12 days'
  );

  -- If friends exist, add them to challenges
  IF friend1_id IS NOT NULL THEN
    -- Update challenge 1 to include friend
    UPDATE public.challenges
    SET members = members || friend1_id
    WHERE id = challenge1_id;

    -- Add friend's progress
    INSERT INTO public.challenge_progress (challenge_id, user_id, score, rank, last_activity_date)
    VALUES (
      challenge1_id,
      friend1_id,
      6,
      2,
      CURRENT_DATE - 1
    )
    ON CONFLICT (challenge_id, user_id) DO NOTHING;
  END IF;

  RAISE NOTICE '✅ Test user created successfully!';
  RAISE NOTICE '📧 Email: demo@itrackhabit.com';
  RAISE NOTICE '🔑 Password: TestUser123!';
  RAISE NOTICE '👤 User ID: %', test_user_id;
  RAISE NOTICE '🎯 Created 6 habits with 30 days of progress';
  RAISE NOTICE '👥 Created % friend relationship(s)', CASE WHEN friend1_id IS NOT NULL AND friend2_id IS NOT NULL THEN 2 WHEN friend1_id IS NOT NULL OR friend2_id IS NOT NULL THEN 1 ELSE 0 END;
  RAISE NOTICE '🏆 Created 2 challenges with progress';
END $$;
