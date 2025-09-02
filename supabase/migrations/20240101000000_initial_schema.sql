-- Initial schema for iTrackHabit
-- Creates tables for users, habits, habit progress, friends, and challenges

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_cron";

-- Users table (extends Supabase auth.users)
CREATE TABLE public.users (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  avatar_url TEXT,
  subscription_status TEXT DEFAULT 'free' CHECK (subscription_status IN ('free', 'premium', 'trial')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);


-- Habits table
CREATE TABLE public.habits (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  notes TEXT,
  frequency TEXT NOT NULL DEFAULT 'daily' CHECK (frequency IN ('daily', 'weekly', 'custom')),
  is_shared BOOLEAN DEFAULT FALSE,
  type TEXT DEFAULT 'manual' CHECK (type IN ('manual', 'health', 'location', 'app_usage')),
  health_config JSONB,
  target_config JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  deleted_at TIMESTAMP WITH TIME ZONE
);

-- Habit progress table
CREATE TABLE public.habit_progress (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  habit_id UUID REFERENCES public.habits(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('done', 'skip', 'partial')),
  current_value DECIMAL,
  target_value DECIMAL,
  unit TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(habit_id, date)
);

-- Friends table
CREATE TABLE public.friends (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  friend_user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'blocked')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, friend_user_id),
  CHECK (user_id != friend_user_id)
);

-- Challenges table
CREATE TABLE public.challenges (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  creator_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL CHECK (type IN ('streak', 'completion', 'custom')),
  habit_id UUID REFERENCES public.habits(id) ON DELETE SET NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  members UUID[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CHECK (end_date > start_date)
);

-- Challenge progress table (for tracking individual member progress in challenges)
CREATE TABLE public.challenge_progress (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  challenge_id UUID REFERENCES public.challenges(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  score INTEGER DEFAULT 0,
  rank INTEGER,
  last_activity_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(challenge_id, user_id)
);

-- Indexes for better performance
CREATE INDEX idx_habits_user_id ON public.habits(user_id);
CREATE INDEX idx_habits_created_at ON public.habits(created_at);
CREATE INDEX idx_habit_progress_habit_id ON public.habit_progress(habit_id);
CREATE INDEX idx_habit_progress_date ON public.habit_progress(date);
CREATE INDEX idx_habit_progress_habit_date ON public.habit_progress(habit_id, date);
CREATE INDEX idx_friends_user_id ON public.friends(user_id);
CREATE INDEX idx_friends_friend_user_id ON public.friends(friend_user_id);
CREATE INDEX idx_friends_status ON public.friends(status);
CREATE INDEX idx_challenges_creator_id ON public.challenges(creator_id);
CREATE INDEX idx_challenges_start_date ON public.challenges(start_date);
CREATE INDEX idx_challenges_end_date ON public.challenges(end_date);
CREATE INDEX idx_challenge_progress_challenge_id ON public.challenge_progress(challenge_id);
CREATE INDEX idx_challenge_progress_user_id ON public.challenge_progress(user_id);

-- Row Level Security (RLS) policies

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friends ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_progress ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view their own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id);

-- Habits policies
CREATE POLICY "Users can view their own habits" ON public.habits
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own habits" ON public.habits
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own habits" ON public.habits
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own habits" ON public.habits
  FOR DELETE USING (auth.uid() = user_id);

-- Habit progress policies
CREATE POLICY "Users can view progress for their own habits" ON public.habit_progress
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.habits 
      WHERE habits.id = habit_progress.habit_id 
      AND habits.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create progress for their own habits" ON public.habit_progress
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.habits 
      WHERE habits.id = habit_progress.habit_id 
      AND habits.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update progress for their own habits" ON public.habit_progress
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.habits 
      WHERE habits.id = habit_progress.habit_id 
      AND habits.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete progress for their own habits" ON public.habit_progress
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.habits 
      WHERE habits.id = habit_progress.habit_id 
      AND habits.user_id = auth.uid()
    )
  );

-- Friends policies
CREATE POLICY "Users can view their own friendships" ON public.friends
  FOR SELECT USING (auth.uid() = user_id OR auth.uid() = friend_user_id);

CREATE POLICY "Users can create friend requests" ON public.friends
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update friend requests they're involved in" ON public.friends
  FOR UPDATE USING (auth.uid() = user_id OR auth.uid() = friend_user_id);

CREATE POLICY "Users can delete their own friend connections" ON public.friends
  FOR DELETE USING (auth.uid() = user_id);

-- Challenges policies
CREATE POLICY "Users can view all challenges" ON public.challenges
  FOR SELECT USING (true);

CREATE POLICY "Users can create challenges" ON public.challenges
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Challenge creators can update their challenges" ON public.challenges
  FOR UPDATE USING (auth.uid() = creator_id);

CREATE POLICY "Challenge creators can delete their challenges" ON public.challenges
  FOR DELETE USING (auth.uid() = creator_id);

-- Challenge progress policies
CREATE POLICY "Users can view challenge progress for challenges they're in" ON public.challenge_progress
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.challenges 
      WHERE challenges.id = challenge_progress.challenge_id 
      AND (auth.uid() = ANY(challenges.members) OR auth.uid() = challenges.creator_id)
    )
  );

CREATE POLICY "Users can update their own challenge progress" ON public.challenge_progress
  FOR ALL USING (auth.uid() = user_id);

-- Functions and triggers

-- Function to automatically create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'name', 'Anonymous'), NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create user profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at timestamps
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_habits_updated_at BEFORE UPDATE ON public.habits
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_habit_progress_updated_at BEFORE UPDATE ON public.habit_progress
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_friends_updated_at BEFORE UPDATE ON public.friends
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_challenges_updated_at BEFORE UPDATE ON public.challenges
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_challenge_progress_updated_at BEFORE UPDATE ON public.challenge_progress
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();