#!/usr/bin/env node

/**
 * Direct Database Population
 *
 * This script directly clears the users table and creates fresh test data
 * using the most direct approach possible.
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

async function clearUsersTable() {
  console.log("🗑️  Clearing users table...");

  try {
    // Get all users first
    const { data: existingUsers, error: fetchError } = await supabase
      .from("users")
      .select("id");

    if (fetchError) {
      console.warn(`   ⚠️  Error fetching users:`, fetchError.message);
      return;
    }

    if (existingUsers && existingUsers.length > 0) {
      console.log(`   📊 Found ${existingUsers.length} existing users`);

      // Delete all users
      const { error: deleteError } = await supabase
        .from("users")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");

      if (deleteError) {
        console.warn(`   ⚠️  Error deleting users:`, deleteError.message);
      } else {
        console.log(
          `   ✅ Cleared ${existingUsers.length} users from database`
        );
      }
    } else {
      console.log(`   ✅ Users table is already empty`);
    }
  } catch (error) {
    console.warn(`   ⚠️  Error clearing users table:`, error.message);
  }
}

async function createTestUsers() {
  console.log("👥 Creating test users...");

  // Use completely unique identifiers
  const timestamp = Date.now();
  const randomId = Math.random().toString(36).substring(2, 15);

  const testUsers = [
    {
      email: `alice-${timestamp}-${randomId}@example.com`,
      password: "password123",
      name: "Alice Johnson",
      subscription_status: "premium",
    },
    {
      email: `bob-${timestamp}-${randomId}@example.com`,
      password: "password123",
      name: "Bob Smith",
      subscription_status: "free",
    },
    {
      email: `charlie-${timestamp}-${randomId}@example.com`,
      password: "password123",
      name: "Charlie Brown",
      subscription_status: "trial",
    },
  ];

  const createdUsers = [];

  for (const userData of testUsers) {
    try {
      console.log(`   🔐 Creating user: ${userData.name}`);

      // Create auth user
      const { data: authData, error: authError } =
        await supabase.auth.admin.createUser({
          email: userData.email,
          password: userData.password,
          email_confirm: true,
        });

      if (authError) {
        console.warn(
          `   ⚠️  Auth error for ${userData.email}:`,
          authError.message
        );
        continue;
      }

      // Create user profile
      const userProfile = {
        id: authData.user.id,
        email: userData.email,
        name: userData.name,
        subscription_status: userData.subscription_status,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { error: profileError } = await supabase
        .from("users")
        .insert(userProfile);

      if (profileError) {
        console.warn(
          `   ⚠️  Profile error for ${userData.email}:`,
          profileError.message
        );
        continue;
      }

      createdUsers.push(userProfile);
      console.log(`   ✅ Created user: ${userData.name} (${userData.email})`);

      // Wait between users to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 3000));
    } catch (error) {
      console.warn(
        `   ⚠️  Error creating user ${userData.email}:`,
        error.message
      );
    }
  }

  return createdUsers;
}

async function createTestHabits(users) {
  console.log("🎯 Creating test habits...");

  const testHabits = [
    {
      title: "Morning Exercise",
      description: "30 minutes of cardio workout",
      frequency: "daily",
      category: "Health",
      target_value: 30,
      unit: "minutes",
      is_time_based: true,
      color: "#4CAF50",
    },
    {
      title: "Read Books",
      description: "Read for personal development",
      frequency: "daily",
      category: "Learning",
      target_value: 20,
      unit: "minutes",
      is_time_based: true,
      color: "#2196F3",
    },
    {
      title: "Meditation",
      description: "Mindfulness practice",
      frequency: "daily",
      category: "Wellness",
      target_value: 15,
      unit: "minutes",
      is_time_based: true,
      color: "#9C27B0",
    },
  ];

  const createdHabits = [];

  for (const user of users) {
    for (const habitData of testHabits) {
      try {
        const habit = {
          id: uuidv4(),
          user_id: user.id,
          title: habitData.title,
          description: habitData.description,
          frequency: habitData.frequency,
          category: habitData.category,
          target_value: habitData.target_value,
          unit: habitData.unit,
          is_time_based: habitData.is_time_based,
          color: habitData.color,
          is_shared: Math.random() > 0.5,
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

  return createdHabits;
}

async function createTestProgress(habits) {
  console.log("📊 Creating test progress data...");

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
          const progress = {
            id: uuidv4(),
            habit_id: habit.id,
            user_id: habit.user_id,
            date: dateStr,
            status: "done",
            current_value: habit.target_value,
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

  console.log(`   ✅ Created ${createdProgress.length} progress entries`);
  return createdProgress;
}

async function createTestChallenges(users) {
  console.log("🏆 Creating test challenges...");

  const testChallenges = [
    {
      title: "30-Day Fitness Challenge",
      description: "Complete daily workouts for 30 days",
      start_date: "2024-01-01",
      end_date: "2024-01-31",
      max_participants: 10,
      is_public: true,
    },
    {
      title: "Reading Marathon",
      description: "Read 1 hour daily for 2 weeks",
      start_date: "2024-01-15",
      end_date: "2024-01-29",
      max_participants: 5,
      is_public: false,
    },
  ];

  const createdChallenges = [];

  for (const challengeData of testChallenges) {
    try {
      const challenge = {
        id: uuidv4(),
        title: challengeData.title,
        description: challengeData.description,
        start_date: challengeData.start_date,
        end_date: challengeData.end_date,
        max_participants: challengeData.max_participants,
        is_public: challengeData.is_public,
        created_by: users[0].id, // Alice creates the challenges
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

  return createdChallenges;
}

async function createTestFriendships(users) {
  console.log("👫 Creating test friendships...");

  if (users.length < 2) {
    console.log("   ⚠️  Not enough users to create friendships");
    return [];
  }

  const createdFriendships = [];

  try {
    // Alice and Bob are friends
    const friendship1 = {
      id: uuidv4(),
      user_id: users[0].id, // Alice
      friend_id: users[1].id, // Bob
      status: "accepted",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { error: error1 } = await supabase
      .from("friendships")
      .insert(friendship1);

    if (error1) {
      console.warn(`   ⚠️  Error creating friendship 1:`, error1.message);
    } else {
      createdFriendships.push(friendship1);
      console.log(
        `   ✅ Created friendship: ${users[0].name} ↔ ${users[1].name}`
      );
    }

    // Bob and Charlie are friends
    const friendship2 = {
      id: uuidv4(),
      user_id: users[1].id, // Bob
      friend_id: users[2].id, // Charlie
      status: "accepted",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { error: error2 } = await supabase
      .from("friendships")
      .insert(friendship2);

    if (error2) {
      console.warn(`   ⚠️  Error creating friendship 2:`, error2.message);
    } else {
      createdFriendships.push(friendship2);
      console.log(
        `   ✅ Created friendship: ${users[1].name} ↔ ${users[2].name}`
      );
    }
  } catch (error) {
    console.warn(`   ⚠️  Error creating friendships:`, error.message);
  }

  return createdFriendships;
}

async function main() {
  console.log("🚀 Starting direct database population...\n");

  try {
    // Step 1: Clear users table
    await clearUsersTable();
    console.log();

    // Step 2: Create test users
    const users = await createTestUsers();
    console.log();

    if (users.length === 0) {
      console.error("❌ No users created. Cannot proceed with seeding.");
      process.exit(1);
    }

    // Step 3: Create test habits
    const habits = await createTestHabits(users);
    console.log();

    // Step 4: Create test progress
    const progress = await createTestProgress(habits);
    console.log();

    // Step 5: Create test challenges
    const challenges = await createTestChallenges(users);
    console.log();

    // Step 6: Create test friendships
    const friendships = await createTestFriendships(users);
    console.log();

    // Summary
    console.log("🎉 Direct database population completed successfully!");
    console.log("\n📊 Summary:");
    console.log(`   - Users created: ${users.length}`);
    console.log(`   - Habits created: ${habits.length}`);
    console.log(`   - Progress entries: ${progress.length}`);
    console.log(`   - Challenges created: ${challenges.length}`);
    console.log(`   - Friendships created: ${friendships.length}`);
    console.log("\n🔑 Test User Credentials:");
    users.forEach((user) => {
      console.log(`   - ${user.name}: ${user.email} / password123`);
    });
    console.log("\n✅ Database is now populated with fresh test data!");
  } catch (error) {
    console.error("\n❌ Direct population process failed:", error);
    process.exit(1);
  }
}

// Run the script
main().catch(console.error);
