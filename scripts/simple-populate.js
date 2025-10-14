#!/usr/bin/env node

/**
 * Simple Database Population
 *
 * This script populates the database with basic test data
 * using only the columns that exist in the current schema.
 */

import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { v4 as uuidv4 } from "uuid";

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ Missing required environment variables:");
  console.error("   SUPABASE_URL:", supabaseUrl ? "✅" : "❌");
  console.error(
    "   SUPABASE_SERVICE_ROLE_KEY:",
    supabaseServiceKey ? "✅" : "❌"
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function getExistingUsers() {
  console.log("👥 Getting existing users...");

  try {
    const { data: users, error } = await supabase
      .from("users")
      .select("id, email, name, subscription_status")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("❌ Error fetching users:", error.message);
      return [];
    }

    console.log(`   📊 Found ${users.length} existing users`);
    users.forEach((user, index) => {
      console.log(
        `   ${index + 1}. ${user.name} (${user.email}) - ${
          user.subscription_status
        }`
      );
    });

    return users;
  } catch (error) {
    console.error("❌ Error getting users:", error.message);
    return [];
  }
}

async function createSimpleHabits(users) {
  console.log("\n🎯 Creating simple habits...");

  const habitTemplates = [
    {
      title: "Morning Exercise",
      description: "30 minutes of cardio workout",
      frequency: "daily",
      target_value: 30,
      unit: "minutes",
      is_time_based: true,
      color: "#4CAF50",
    },
    {
      title: "Read Books",
      description: "Read for personal development",
      frequency: "daily",
      target_value: 20,
      unit: "minutes",
      is_time_based: true,
      color: "#2196F3",
    },
    {
      title: "Meditation",
      description: "Mindfulness practice",
      frequency: "daily",
      target_value: 15,
      unit: "minutes",
      is_time_based: true,
      color: "#9C27B0",
    },
    {
      title: "Drink Water",
      description: "Stay hydrated throughout the day",
      frequency: "daily",
      target_value: 8,
      unit: "glasses",
      is_time_based: false,
      color: "#00BCD4",
    },
    {
      title: "Learn Spanish",
      description: "Practice Spanish language skills",
      frequency: "daily",
      target_value: 15,
      unit: "minutes",
      is_time_based: true,
      color: "#FF9800",
    },
  ];

  const createdHabits = [];

  for (const user of users) {
    // Each user gets 3-4 random habits
    const numHabits = Math.floor(Math.random() * 2) + 3; // 3-4 habits
    const userHabits = habitTemplates
      .sort(() => 0.5 - Math.random())
      .slice(0, numHabits);

    for (const habitData of userHabits) {
      try {
        const habit = {
          id: uuidv4(),
          user_id: user.id,
          title: habitData.title,
          description: habitData.description,
          frequency: habitData.frequency,
          target_value: habitData.target_value,
          unit: habitData.unit,
          is_time_based: habitData.is_time_based,
          color: habitData.color,
          is_shared: Math.random() > 0.6, // 40% chance of being shared
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        const { error } = await supabase.from("habits").insert(habit);

        if (error) {
          console.warn(
            `   ⚠️  Error creating habit for ${user.name}:`,
            error.message
          );
          continue;
        }

        createdHabits.push(habit);
        console.log(
          `   ✅ Created habit "${habitData.title}" for ${user.name}`
        );
      } catch (error) {
        console.warn(`   ⚠️  Error creating habit:`, error.message);
      }
    }
  }

  console.log(`\n✅ Created ${createdHabits.length} habits\n`);
  return createdHabits;
}

async function createSimpleProgress(habits) {
  console.log("📊 Creating simple progress data...");

  const createdProgress = [];

  for (const habit of habits) {
    // Create progress for the last 14 days
    for (let i = 13; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];

      // Random completion (70% chance)
      if (Math.random() < 0.7) {
        try {
          // Random current value (80-120% of target)
          const currentValue = Math.floor(
            habit.target_value * (0.8 + Math.random() * 0.4)
          );

          const progress = {
            id: uuidv4(),
            habit_id: habit.id,
            user_id: habit.user_id,
            date: dateStr,
            status: "done",
            current_value: currentValue,
            target_value: habit.target_value,
            unit: habit.unit,
            notes: `Completed on ${dateStr}`,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };

          const { error } = await supabase
            .from("habit_progress")
            .insert(progress);

          if (error) {
            console.warn(`   ⚠️  Error creating progress:`, error.message);
            continue;
          }

          createdProgress.push(progress);
        } catch (error) {
          console.warn(`   ⚠️  Error creating progress:`, error.message);
        }
      }
    }
  }

  console.log(`✅ Created ${createdProgress.length} progress entries\n`);
  return createdProgress;
}

async function createSimpleChallenges(users) {
  console.log("🏆 Creating simple challenges...");

  const challengeTemplates = [
    {
      title: "30-Day Fitness Challenge",
      description: "Complete daily workouts for 30 days straight",
      start_date: "2024-01-01",
      end_date: "2024-01-31",
      max_participants: 20,
      is_public: true,
    },
    {
      title: "Reading Marathon",
      description: "Read 1 hour daily for 2 weeks",
      start_date: "2024-01-15",
      end_date: "2024-01-29",
      max_participants: 10,
      is_public: true,
    },
    {
      title: "Meditation Mastery",
      description: "Daily meditation practice for 21 days",
      start_date: "2024-02-01",
      end_date: "2024-02-21",
      max_participants: 15,
      is_public: false,
    },
  ];

  const createdChallenges = [];

  for (const challengeData of challengeTemplates) {
    try {
      const challenge = {
        id: uuidv4(),
        title: challengeData.title,
        description: challengeData.description,
        start_date: challengeData.start_date,
        end_date: challengeData.end_date,
        max_participants: challengeData.max_participants,
        is_public: challengeData.is_public,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from("challenges").insert(challenge);

      if (error) {
        console.warn(`   ⚠️  Error creating challenge:`, error.message);
        continue;
      }

      createdChallenges.push(challenge);
      console.log(`   ✅ Created challenge: ${challengeData.title}`);
    } catch (error) {
      console.warn(`   ⚠️  Error creating challenge:`, error.message);
    }
  }

  console.log(`\n✅ Created ${createdChallenges.length} challenges\n`);
  return createdChallenges;
}

async function main() {
  console.log("🚀 Starting simple database population...\n");

  try {
    // Step 1: Get existing users
    const users = await getExistingUsers();
    if (users.length === 0) {
      console.error("❌ No users found. Cannot proceed with seeding.");
      process.exit(1);
    }

    // Step 2: Create simple habits
    const habits = await createSimpleHabits(users);

    // Step 3: Create simple progress
    const progress = await createSimpleProgress(habits);

    // Step 4: Create simple challenges
    const challenges = await createSimpleChallenges(users);

    // Final summary
    console.log("🎉 Simple database population completed successfully!");
    console.log("\n📊 Final Summary:");
    console.log(`   - Users: ${users.length}`);
    console.log(`   - Habits: ${habits.length}`);
    console.log(`   - Progress entries: ${progress.length}`);
    console.log(`   - Challenges: ${challenges.length}`);

    console.log("\n🔑 Test User Credentials:");
    users.forEach((user, index) => {
      console.log(
        `   ${index + 1}. ${user.name} (${
          user.email
        }) - Password: password123 - Status: ${user.subscription_status}`
      );
    });

    console.log("\n✅ Database is now populated with test data!");
    console.log("🚀 Your app is ready for testing!");
  } catch (error) {
    console.error("\n❌ Population process failed:", error);
    process.exit(1);
  }
}

// Run the script
main().catch(console.error);
