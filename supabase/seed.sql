-- Seed data for iTrackHabit
-- This file contains sample data for development and testing

-- Note: This seed data will only work after users have been created through Supabase Auth
-- The user IDs below are examples and should be replaced with actual user IDs from auth.users

-- Sample challenges (these can be created without specific users)
INSERT INTO public.challenges (id, creator_id, title, description, type, start_date, end_date, members) VALUES
  (
    '550e8400-e29b-41d4-a716-446655440001'::uuid,
    '550e8400-e29b-41d4-a716-446655440100'::uuid, -- Replace with actual user ID
    '30-Day Fitness Challenge',
    'Join others in building better fitness habits with daily exercise',
    'streak',
    CURRENT_DATE,
    CURRENT_DATE + INTERVAL '30 days',
    '{"550e8400-e29b-41d4-a716-446655440100"}'::uuid[]
  ),
  (
    '550e8400-e29b-41d4-a716-446655440002'::uuid,
    '550e8400-e29b-41d4-a716-446655440100'::uuid, -- Replace with actual user ID
    'Meditation Week',
    'Practice mindfulness and meditation for mental well-being',
    'completion',
    CURRENT_DATE,
    CURRENT_DATE + INTERVAL '7 days',
    '{"550e8400-e29b-41d4-a716-446655440100"}'::uuid[]
  ),
  (
    '550e8400-e29b-41d4-a716-446655440003'::uuid,
    '550e8400-e29b-41d4-a716-446655440100'::uuid, -- Replace with actual user ID
    'Reading Marathon',
    'Read for at least 30 minutes every day',
    'custom',
    CURRENT_DATE,
    CURRENT_DATE + INTERVAL '21 days',
    '{"550e8400-e29b-41d4-a716-446655440100"}'::uuid[]
  );

-- Instructions for using seed data:
-- 1. First, create users through the app or Supabase Auth
-- 2. Update the creator_id and members arrays with actual user IDs from auth.users
-- 3. Run this seed file: psql -d your_database -f seed.sql
-- 
-- To get user IDs, run: SELECT id, email FROM auth.users;