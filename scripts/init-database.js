import { supabaseAdmin } from '../config/supabase.js'
import fs from 'fs'
import path from 'path'

const initializeDatabase = async () => {
  try {
    console.log('🗄️ Initializing database schema...')
    
    // First, let's create the badges table with a simple query
    console.log('📝 Creating badges table...')
    
    const createBadgesTable = `
      CREATE TABLE IF NOT EXISTS public.badges (
        id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        icon_emoji VARCHAR(10),
        condition_type VARCHAR(50) NOT NULL,
        condition_value INTEGER NOT NULL,
        xp_reward INTEGER DEFAULT 10,
        rarity VARCHAR(20) DEFAULT 'common' CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `
    
    const { error: createError } = await supabaseAdmin
      .rpc('exec_sql', { sql: createBadgesTable })
      .then(() => ({ error: null }))
      .catch((err) => {
        console.log('Direct table creation failed, trying alternative method...')
        return { error: err }
      })

    // Alternative: Insert badges directly using the API
    console.log('📝 Inserting default badges...')
    
    const defaultBadges = [
      {
        name: 'First Step',
        description: 'Complete your first habit',
        icon_emoji: '🎯',
        condition_type: 'completion_count',
        condition_value: 1,
        xp_reward: 10,
        rarity: 'common'
      },
      {
        name: 'Week Warrior',
        description: 'Complete 7 days in a row',
        icon_emoji: '🔥',
        condition_type: 'streak',
        condition_value: 7,
        xp_reward: 50,
        rarity: 'common'
      },
      {
        name: 'Habit Hero',
        description: 'Complete 30 days in a row',
        icon_emoji: '🏆',
        condition_type: 'streak',
        condition_value: 30,
        xp_reward: 200,
        rarity: 'rare'
      },
      {
        name: 'Century Club',
        description: 'Complete 100 total habits',
        icon_emoji: '💯',
        condition_type: 'total_completions',
        condition_value: 100,
        xp_reward: 500,
        rarity: 'epic'
      },
      {
        name: 'Streak Master',
        description: 'Achieve a 100-day streak',
        icon_emoji: '👑',
        condition_type: 'streak',
        condition_value: 100,
        xp_reward: 1000,
        rarity: 'legendary'
      },
      {
        name: 'Perfect Week',
        description: 'Complete all habits for 7 days straight',
        icon_emoji: '⭐',
        condition_type: 'perfect_week',
        condition_value: 1,
        xp_reward: 100,
        rarity: 'rare'
      }
    ]

    // Check if badges table exists by trying to read from it
    const { data: existingBadges, error: readError } = await supabaseAdmin
      .from('badges')
      .select('id')
      .limit(1)

    if (readError) {
      console.log('❌ Badges table does not exist. This requires manual schema setup.')
      console.log('🔧 Please run the following SQL in your Supabase SQL editor:')
      console.log('')
      console.log(createBadgesTable)
      console.log('')
      console.log('📝 Then insert the default badges manually or rerun this script.')
      return
    }

    if (existingBadges && existingBadges.length === 0) {
      // Insert default badges
      const { error: insertError } = await supabaseAdmin
        .from('badges')
        .insert(defaultBadges)

      if (insertError) {
        console.log('⚠️ Error inserting badges (they might already exist):', insertError.message)
      } else {
        console.log('✅ Default badges inserted successfully!')
      }
    } else {
      console.log('✅ Badges table already has data, skipping insert.')
    }

    console.log('🎉 Database initialization completed!')
    
  } catch (error) {
    console.error('❌ Database initialization error:', error)
  }
}

initializeDatabase()