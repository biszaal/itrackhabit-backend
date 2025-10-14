#!/usr/bin/env node

/**
 * Complete Database Population
 *
 * This script populates ALL database tables with comprehensive test data:
 * - Users (auth + profiles)
 * - Habits (with proper relationships)
 * - Habit Progress (with realistic data)
 * - Challenges (with participants)
 * - Friendships (social connections)
 * - Challenge Progress (participation data)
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

async function clearAllTables() {
  console.log("🗑️  Clearing all database tables...");

  try {
    // Clear in reverse dependency order
    const tables = [
      "habit_progress",
      "challenge_progress",
      "friendships",
      "challenges",
      "habits",
      "users",
    ];

    for (const table of tables) {
      try {
        const { error } = await supabase
          .from(table)
          .delete()
          .neq("id", "00000000-0000-0000-0000-000000000000");

        if (error) {
          console.warn(`   ⚠️  Could not clear ${table}:`, error.message);
        } else {
          console.log(`   ✅ Cleared ${table}`);
        }
      } catch (error) {
        console.warn(`   ⚠️  Error clearing ${table}:`, error.message);
      }
    }

    // Also clear auth users
    try {
      const { data: authUsers } = await supabase.auth.admin.listUsers();
      if (authUsers && authUsers.users) {
        for (const user of authUsers.users) {
          await supabase.auth.admin.deleteUser(user.id);
        }
        console.log(`   ✅ Cleared ${authUsers.users.length} auth users`);
      }
    } catch (error) {
      console.warn(`   ⚠️  Error clearing auth users:`, error.message);
    }

    console.log("✅ All tables cleared successfully\n");
  } catch (error) {
    console.warn("⚠️  Some tables may not have been cleared:", error.message);
  }
}

async function createTestUsers() {
  console.log("👥 Creating test users...");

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
    {
      email: `diana-${timestamp}-${randomId}@example.com`,
      password: "password123",
      name: "Diana Prince",
      subscription_status: "premium",
    },
    {
      email: `eve-${timestamp}-${randomId}@example.com`,
      password: "password123",
      name: "Eve Wilson",
      subscription_status: "free",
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
      await new Promise((resolve) => setTimeout(resolve, 2000));
    } catch (error) {
      console.warn(
        `   ⚠️  Error creating user ${userData.email}:`,
        error.message
      );
    }
  }

  console.log(`\n✅ Created ${createdUsers.length} users\n`);
  return createdUsers;
}

async function createTestHabits(users) {
  console.log("🎯 Creating test habits...");

  const habitTemplates = [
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
    {
      title: "Drink Water",
      description: "Stay hydrated throughout the day",
      frequency: "daily",
      category: "Health",
      target_value: 8,
      unit: "glasses",
      is_time_based: false,
      color: "#00BCD4",
    },
    {
      title: "Learn Spanish",
      description: "Practice Spanish language skills",
      frequency: "daily",
      category: "Learning",
      target_value: 15,
      unit: "minutes",
      is_time_based: true,
      color: "#FF9800",
    },
    {
      title: "Walk 10,000 Steps",
      description: "Daily walking goal",
      frequency: "daily",
      category: "Health",
      target_value: 10000,
      unit: "steps",
      is_time_based: false,
      color: "#8BC34A",
    },
  ];

  const createdHabits = [];

  for (const user of users) {
    // Each user gets 3-5 random habits
    const numHabits = Math.floor(Math.random() * 3) + 3; // 3-5 habits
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
          category: habitData.category,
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

async function createTestProgress(habits) {
  console.log("📊 Creating test progress data...");

  const createdProgress = [];

  for (const habit of habits) {
    // Create progress for the last 30 days
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];

      // Random completion (60-80% chance based on habit type)
      const completionRate = habit.is_time_based ? 0.7 : 0.8;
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

  console.log(`✅ Created ${createdProgress.length} progress entries\n`);
  return createdProgress;
}

async function createTestChallenges(users) {
  console.log("🏆 Creating test challenges...");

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
    {
      title: "Hydration Hero",
      description: "Drink 8 glasses of water daily for a month",
      start_date: "2024-01-10",
      end_date: "2024-02-10",
      max_participants: 25,
      is_public: true,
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

  console.log(`\n✅ Created ${createdChallenges.length} challenges\n`);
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

    // Alice and Diana are friends
    if (users.length > 3) {
      const friendship3 = {
        id: uuidv4(),
        user_id: users[0].id, // Alice
        friend_id: users[3].id, // Diana
        status: "accepted",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { error: error3 } = await supabase
        .from("friendships")
        .insert(friendship3);

      if (error3) {
        console.warn(`   ⚠️  Error creating friendship 3:`, error3.message);
      } else {
        createdFriendships.push(friendship3);
        console.log(
          `   ✅ Created friendship: ${users[0].name} ↔ ${users[3].name}`
        );
      }
    }
  } catch (error) {
    console.warn(`   ⚠️  Error creating friendships:`, error.message);
  }

  console.log(`\n✅ Created ${createdFriendships.length} friendships\n`);
  return createdFriendships;
}

async function createTestChallengeProgress(challenges, users) {
  console.log("🏅 Creating test challenge progress...");

  const createdChallengeProgress = [];

  for (const challenge of challenges) {
    // Randomly select 2-4 participants for each challenge
    const numParticipants = Math.floor(Math.random() * 3) + 2; // 2-4 participants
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
          progress_count: Math.floor(Math.random() * 20) + 1, // 1-20 progress entries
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
  console.log("🚀 Starting complete database population...\n");

  try {
    // Step 1: Clear all tables
    await clearAllTables();

    // Step 2: Create test users
    const users = await createTestUsers();
    if (users.length === 0) {
      console.error("❌ No users created. Cannot proceed with seeding.");
      process.exit(1);
    }

    // Step 3: Create test habits
    const habits = await createTestHabits(users);

    // Step 4: Create test progress
    const progress = await createTestProgress(habits);

    // Step 5: Create test challenges
    const challenges = await createTestChallenges(users);

    // Step 6: Create test friendships
    const friendships = await createTestFriendships(users);

    // Step 7: Create test challenge progress
    const challengeProgress = await createTestChallengeProgress(
      challenges,
      users
    );

    // Final summary
    console.log("🎉 Complete database population finished successfully!");
    console.log("\n📊 Final Summary:");
    console.log(`   - Users: ${users.length}`);
    console.log(`   - Habits: ${habits.length}`);
    console.log(`   - Progress entries: ${progress.length}`);
    console.log(`   - Challenges: ${challenges.length}`);
    console.log(`   - Friendships: ${friendships.length}`);
    console.log(`   - Challenge progress: ${challengeProgress.length}`);

    console.log("\n🔑 Test User Credentials:");
    users.forEach((user, index) => {
      console.log(
        `   ${index + 1}. ${user.name} (${
          user.email
        }) - Password: password123 - Status: ${user.subscription_status}`
      );
    });

    console.log(
      "\n✅ All database tables are now populated with comprehensive test data!"
    );
    console.log("🚀 Your app is ready for full testing with realistic data!");
  } catch (error) {
    console.error("\n❌ Complete population process failed:", error);
    process.exit(1);
  }
}

// Run the script
main().catch(console.error);
