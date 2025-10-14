#!/usr/bin/env node

/**
 * Create Demo User for App Store Testing
 *
 * This script creates a demo user account specifically for App Store review
 * with sample habits and progress data.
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

async function createDemoUser() {
  console.log("👤 Creating demo user for App Store testing...");

  const demoUserData = {
    email: "demo@itrackhabit.com",
    password: "DemoUser123",
    name: "Demo User",
    subscription_status: "premium",
  };

  try {
    console.log(`   🔐 Creating demo user: ${demoUserData.name}`);

    // Create auth user
    const { data: authData, error: authError } =
      await supabase.auth.admin.createUser({
        email: demoUserData.email,
        password: demoUserData.password,
        email_confirm: true,
      });

    if (authError) {
      console.error(`   ❌ Auth error:`, authError.message);
      return null;
    }

    // Create user profile
    const userProfile = {
      id: authData.user.id,
      email: demoUserData.email,
      name: demoUserData.name,
      subscription_status: demoUserData.subscription_status,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { error: profileError } = await supabase
      .from("users")
      .insert(userProfile);

    if (profileError) {
      console.error(`   ❌ Profile error:`, profileError.message);
      return null;
    }

    console.log(
      `   ✅ Created demo user: ${demoUserData.name} (${demoUserData.email})`
    );
    return userProfile;
  } catch (error) {
    console.error(`   ❌ Error creating demo user:`, error.message);
    return null;
  }
}

async function createDemoHabits(user) {
  console.log("\n🎯 Creating demo habits...");

  const demoHabits = [
    {
      title: "Morning Exercise",
      frequency: "daily",
      target_value: 30,
      unit: "minutes",
    },
    {
      title: "Read Books",
      frequency: "daily",
      target_value: 20,
      unit: "minutes",
    },
    {
      title: "Meditation",
      frequency: "daily",
      target_value: 15,
      unit: "minutes",
    },
    {
      title: "Drink Water",
      frequency: "daily",
      target_value: 8,
      unit: "glasses",
    },
    {
      title: "Learn Spanish",
      frequency: "daily",
      target_value: 15,
      unit: "minutes",
    },
    {
      title: "Practice Guitar",
      frequency: "daily",
      target_value: 30,
      unit: "minutes",
    },
  ];

  const createdHabits = [];

  for (const habitData of demoHabits) {
    try {
      const habit = {
        id: uuidv4(),
        user_id: user.id,
        title: habitData.title,
        frequency: habitData.frequency,
        target_value: habitData.target_value,
        unit: habitData.unit,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from("habits").insert(habit);

      if (error) {
        console.warn(`   ⚠️  Error creating habit:`, error.message);
        continue;
      }

      createdHabits.push(habit);
      console.log(`   ✅ Created demo habit: ${habitData.title}`);
    } catch (error) {
      console.warn(`   ⚠️  Error creating habit:`, error.message);
    }
  }

  console.log(`\n✅ Created ${createdHabits.length} demo habits\n`);
  return createdHabits;
}

async function createDemoProgress(habits) {
  console.log("📊 Creating demo progress data...");

  const createdProgress = [];

  for (const habit of habits) {
    // Create progress for the last 30 days with realistic patterns
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];

      // Different completion rates for different habits
      let completionRate = 0.7; // Default 70%

      if (habit.title === "Morning Exercise") {
        completionRate = 0.6; // 60% for exercise (more challenging)
      } else if (habit.title === "Drink Water") {
        completionRate = 0.9; // 90% for water (easier)
      } else if (habit.title === "Meditation") {
        completionRate = 0.8; // 80% for meditation
      }

      if (Math.random() < completionRate) {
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

  console.log(`✅ Created ${createdProgress.length} demo progress entries\n`);
  return createdProgress;
}

async function createDemoChallenges(user) {
  console.log("🏆 Creating demo challenges...");

  const demoChallenges = [
    {
      title: "30-Day Fitness Challenge",
      description: "Complete daily workouts for 30 days straight",
      start_date: "2024-01-01",
      end_date: "2024-01-31",
      creator_id: user.id,
    },
    {
      title: "Reading Marathon",
      description: "Read 1 hour daily for 2 weeks",
      start_date: "2024-01-15",
      end_date: "2024-01-29",
      creator_id: user.id,
    },
  ];

  const createdChallenges = [];

  for (const challengeData of demoChallenges) {
    try {
      const challenge = {
        id: uuidv4(),
        title: challengeData.title,
        description: challengeData.description,
        start_date: challengeData.start_date,
        end_date: challengeData.end_date,
        creator_id: challengeData.creator_id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from("challenges").insert(challenge);

      if (error) {
        console.warn(`   ⚠️  Error creating challenge:`, error.message);
        continue;
      }

      createdChallenges.push(challenge);
      console.log(`   ✅ Created demo challenge: ${challengeData.title}`);
    } catch (error) {
      console.warn(`   ⚠️  Error creating challenge:`, error.message);
    }
  }

  console.log(`\n✅ Created ${createdChallenges.length} demo challenges\n`);
  return createdChallenges;
}

async function main() {
  console.log("🚀 Creating demo user for App Store testing...\n");

  try {
    // Step 1: Create demo user
    const user = await createDemoUser();
    if (!user) {
      console.error("❌ Failed to create demo user. Cannot proceed.");
      process.exit(1);
    }

    // Step 2: Create demo habits
    const habits = await createDemoHabits(user);

    // Step 3: Create demo progress
    const progress = await createDemoProgress(habits);

    // Step 4: Create demo challenges
    const challenges = await createDemoChallenges(user);

    // Final summary
    console.log("🎉 Demo user creation completed successfully!");
    console.log("\n📊 Demo User Summary:");
    console.log(`   - User: ${user.name} (${user.email})`);
    console.log(`   - Habits: ${habits.length}`);
    console.log(`   - Progress entries: ${progress.length}`);
    console.log(`   - Challenges: ${challenges.length}`);

    console.log("\n🔑 Demo User Credentials for App Store:");
    console.log(`   Email: ${user.email}`);
    console.log(`   Password: DemoUser123`);
    console.log(`   Status: ${user.subscription_status}`);

    console.log("\n✅ Demo user is ready for App Store testing!");
    console.log(
      "📱 Apple reviewers can use these credentials to test your app."
    );
  } catch (error) {
    console.error("\n❌ Demo user creation failed:", error);
    process.exit(1);
  }
}

// Run the script
main().catch(console.error);
