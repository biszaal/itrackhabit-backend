#!/usr/bin/env node

/**
 * Full Database Population
 *
 * This script populates ALL database tables with comprehensive test data
 * and proper relationships between all entities.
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

async function createHabits(users) {
  console.log("\n🎯 Creating habits for all users...");

  const habitTemplates = [
    {
      title: "Morning Exercise",
      frequency: "daily",
      target_value: 30,
      unit: "minutes",
      is_time_based: true,
    },
    {
      title: "Read Books",
      frequency: "daily",
      target_value: 20,
      unit: "minutes",
      is_time_based: true,
    },
    {
      title: "Meditation",
      frequency: "daily",
      target_value: 15,
      unit: "minutes",
      is_time_based: true,
    },
    {
      title: "Drink Water",
      frequency: "daily",
      target_value: 8,
      unit: "glasses",
      is_time_based: false,
    },
    {
      title: "Learn Spanish",
      frequency: "daily",
      target_value: 15,
      unit: "minutes",
      is_time_based: true,
    },
    {
      title: "Walk 10,000 Steps",
      frequency: "daily",
      target_value: 10000,
      unit: "steps",
      is_time_based: false,
    },
    {
      title: "Practice Guitar",
      frequency: "daily",
      target_value: 30,
      unit: "minutes",
      is_time_based: true,
    },
    {
      title: "Journal Writing",
      frequency: "daily",
      target_value: 10,
      unit: "minutes",
      is_time_based: true,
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
          frequency: habitData.frequency,
          target_value: habitData.target_value,
          unit: habitData.unit,
          is_time_based: habitData.is_time_based,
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

async function createHabitProgress(habits) {
  console.log("📊 Creating habit progress for all habits...");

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

async function createChallenges(users) {
  console.log("🏆 Creating challenges...");

  const challengeTemplates = [
    {
      title: "30-Day Fitness Challenge",
      description: "Complete daily workouts for 30 days straight",
      start_date: "2024-01-01",
      end_date: "2024-01-31",
    },
    {
      title: "Reading Marathon",
      description: "Read 1 hour daily for 2 weeks",
      start_date: "2024-01-15",
      end_date: "2024-01-29",
    },
    {
      title: "Meditation Mastery",
      description: "Daily meditation practice for 21 days",
      start_date: "2024-02-01",
      end_date: "2024-02-21",
    },
    {
      title: "Hydration Hero",
      description: "Drink 8 glasses of water daily for a month",
      start_date: "2024-01-10",
      end_date: "2024-02-10",
    },
    {
      title: "Language Learning Sprint",
      description: "Practice a new language daily for 2 weeks",
      start_date: "2024-02-15",
      end_date: "2024-02-29",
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

async function createChallengeProgress(challenges, users) {
  console.log("🏅 Creating challenge progress (participants)...");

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

async function createFriendships(users) {
  console.log("👫 Creating friendships...");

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
    if (users.length > 2) {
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

    // Charlie and Eve are friends
    if (users.length > 4) {
      const friendship4 = {
        id: uuidv4(),
        user_id: users[2].id, // Charlie
        friend_id: users[4].id, // Eve
        status: "accepted",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { error: error4 } = await supabase
        .from("friendships")
        .insert(friendship4);

      if (error4) {
        console.warn(`   ⚠️  Error creating friendship 4:`, error4.message);
      } else {
        createdFriendships.push(friendship4);
        console.log(
          `   ✅ Created friendship: ${users[2].name} ↔ ${users[4].name}`
        );
      }
    }
  } catch (error) {
    console.warn(`   ⚠️  Error creating friendships:`, error.message);
  }

  console.log(`\n✅ Created ${createdFriendships.length} friendships\n`);
  return createdFriendships;
}

async function main() {
  console.log("🚀 Starting full database population...\n");

  try {
    // Step 1: Get existing users
    const users = await getExistingUsers();
    if (users.length === 0) {
      console.error("❌ No users found. Cannot proceed with seeding.");
      process.exit(1);
    }

    // Step 2: Create habits for all users
    const habits = await createHabits(users);

    // Step 3: Create habit progress for all habits
    const habitProgress = await createHabitProgress(habits);

    // Step 4: Create challenges
    const challenges = await createChallenges(users);

    // Step 5: Create challenge progress (participants)
    const challengeProgress = await createChallengeProgress(challenges, users);

    // Step 6: Create friendships
    const friendships = await createFriendships(users);

    // Final summary
    console.log("🎉 Full database population completed successfully!");
    console.log("\n📊 Final Summary:");
    console.log(`   - Users: ${users.length}`);
    console.log(`   - Habits: ${habits.length}`);
    console.log(`   - Habit Progress: ${habitProgress.length}`);
    console.log(`   - Challenges: ${challenges.length}`);
    console.log(`   - Challenge Progress: ${challengeProgress.length}`);
    console.log(`   - Friendships: ${friendships.length}`);

    console.log("\n🔑 Test User Credentials:");
    users.forEach((user, index) => {
      console.log(
        `   ${index + 1}. ${user.name} (${
          user.email
        }) - Password: password123 - Status: ${user.subscription_status}`
      );
    });

    console.log("\n✅ All database tables are now fully populated!");
    console.log("🚀 Your app is ready for comprehensive testing!");
  } catch (error) {
    console.error("\n❌ Full population process failed:", error);
    process.exit(1);
  }
}

// Run the script
main().catch(console.error);
