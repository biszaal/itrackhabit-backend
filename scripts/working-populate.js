#!/usr/bin/env node

/**
 * Working Database Population
 *
 * This script populates the database using only the columns that actually exist
 * in the current database schema.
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

async function createBasicHabits(users) {
  console.log("\n🎯 Creating basic habits...");

  const habitTemplates = [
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
  ];

  const createdHabits = [];

  for (const user of users) {
    // Each user gets 2-3 random habits
    const numHabits = Math.floor(Math.random() * 2) + 2; // 2-3 habits
    const userHabits = habitTemplates
      .sort(() => 0.5 - Math.random())
      .slice(0, numHabits);

    for (const habitData of userHabits) {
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

async function createBasicProgress(habits) {
  console.log("📊 Creating basic progress data...");

  const createdProgress = [];

  for (const habit of habits) {
    // Create progress for the last 7 days
    for (let i = 6; i >= 0; i--) {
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

async function createBasicChallenges(users) {
  console.log("🏆 Creating basic challenges...");

  const challengeTemplates = [
    {
      title: "30-Day Fitness Challenge",
      description: "Complete daily workouts for 30 days straight",
      start_date: "2024-01-01",
      end_date: "2024-01-31",
      creator_id: users[0].id, // Alice creates the challenges
    },
    {
      title: "Reading Marathon",
      description: "Read 1 hour daily for 2 weeks",
      start_date: "2024-01-15",
      end_date: "2024-01-29",
      creator_id: users[1].id, // Bob creates this one
    },
    {
      title: "Meditation Mastery",
      description: "Daily meditation practice for 21 days",
      start_date: "2024-02-01",
      end_date: "2024-02-21",
      creator_id: users[2].id, // Charlie creates this one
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
      console.log(`   ✅ Created challenge: ${challengeData.title}`);
    } catch (error) {
      console.warn(`   ⚠️  Error creating challenge:`, error.message);
    }
  }

  console.log(`\n✅ Created ${createdChallenges.length} challenges\n`);
  return createdChallenges;
}

async function createBasicChallengeProgress(challenges, users) {
  console.log("🏅 Creating basic challenge progress...");

  const createdChallengeProgress = [];

  for (const challenge of challenges) {
    // Randomly select 2-3 participants for each challenge
    const numParticipants = Math.floor(Math.random() * 2) + 2; // 2-3 participants
    const participants = users
      .sort(() => 0.5 - Math.random())
      .slice(0, numParticipants);

    for (const user of participants) {
      try {
        const challengeProgress = {
          id: uuidv4(),
          challenge_id: challenge.id,
          user_id: user.id,
          joined_at: new Date().toISOString(),
          status: "active",
          progress_count: Math.floor(Math.random() * 15) + 1, // 1-15 progress entries
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        const { error } = await supabase
          .from("challenge_progress")
          .insert(challengeProgress);

        if (error) {
          console.warn(
            `   ⚠️  Error creating challenge progress:`,
            error.message
          );
          continue;
        }

        createdChallengeProgress.push(challengeProgress);
        console.log(
          `   ✅ Added ${user.name} to challenge: ${challenge.title}`
        );
      } catch (error) {
        console.warn(
          `   ⚠️  Error creating challenge progress:`,
          error.message
        );
      }
    }
  }

  console.log(
    `\n✅ Created ${createdChallengeProgress.length} challenge progress entries\n`
  );
  return createdChallengeProgress;
}

async function main() {
  console.log("🚀 Starting working database population...\n");

  try {
    // Step 1: Get existing users
    const users = await getExistingUsers();
    if (users.length === 0) {
      console.error("❌ No users found. Cannot proceed with seeding.");
      process.exit(1);
    }

    // Step 2: Create basic habits
    const habits = await createBasicHabits(users);

    // Step 3: Create basic progress
    const habitProgress = await createBasicProgress(habits);

    // Step 4: Create basic challenges
    const challenges = await createBasicChallenges(users);

    // Step 5: Create basic challenge progress
    const challengeProgress = await createBasicChallengeProgress(
      challenges,
      users
    );

    // Final summary
    console.log("🎉 Working database population completed successfully!");
    console.log("\n📊 Final Summary:");
    console.log(`   - Users: ${users.length}`);
    console.log(`   - Habits: ${habits.length}`);
    console.log(`   - Habit Progress: ${habitProgress.length}`);
    console.log(`   - Challenges: ${challenges.length}`);
    console.log(`   - Challenge Progress: ${challengeProgress.length}`);

    console.log("\n🔑 Test User Credentials:");
    users.forEach((user, index) => {
      console.log(
        `   ${index + 1}. ${user.name} (${
          user.email
        }) - Password: password123 - Status: ${user.subscription_status}`
      );
    });

    console.log("\n✅ Database is now populated with working test data!");
    console.log("🚀 Your app is ready for comprehensive testing!");
  } catch (error) {
    console.error("\n❌ Working population process failed:", error);
    process.exit(1);
  }
}

// Run the script
main().catch(console.error);
