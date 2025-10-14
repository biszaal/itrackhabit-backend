#!/usr/bin/env node

/**
 * Check Database Status
 *
 * This script checks the current state of the database and provides
 * information about existing users and data.
 */

import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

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

async function checkDatabaseStatus() {
  console.log("🔍 Checking database status...\n");

  try {
    // Check users
    console.log("👥 Checking users...");
    const { data: users, error: usersError } = await supabase
      .from("users")
      .select("id, email, name, subscription_status, created_at")
      .order("created_at", { ascending: false });

    if (usersError) {
      console.error("   ❌ Error fetching users:", usersError.message);
    } else {
      console.log(`   📊 Found ${users.length} users in database`);
      if (users.length > 0) {
        console.log("   🔑 Available test users:");
        users.forEach((user, index) => {
          console.log(
            `      ${index + 1}. ${user.name} (${user.email}) - ${
              user.subscription_status
            }`
          );
        });
      }
    }

    // Check habits
    console.log("\n🎯 Checking habits...");
    const { data: habits, error: habitsError } = await supabase
      .from("habits")
      .select("id, title, user_id, created_at")
      .order("created_at", { ascending: false });

    if (habitsError) {
      console.error("   ❌ Error fetching habits:", habitsError.message);
    } else {
      console.log(`   📊 Found ${habits.length} habits in database`);
    }

    // Check progress
    console.log("\n📊 Checking progress...");
    const { data: progress, error: progressError } = await supabase
      .from("habit_progress")
      .select("id, habit_id, user_id, date, status")
      .order("date", { ascending: false });

    if (progressError) {
      console.error("   ❌ Error fetching progress:", progressError.message);
    } else {
      console.log(
        `   📊 Found ${progress.length} progress entries in database`
      );
    }

    // Check challenges
    console.log("\n🏆 Checking challenges...");
    const { data: challenges, error: challengesError } = await supabase
      .from("challenges")
      .select("id, title, created_by, created_at")
      .order("created_at", { ascending: false });

    if (challengesError) {
      console.error(
        "   ❌ Error fetching challenges:",
        challengesError.message
      );
    } else {
      console.log(`   📊 Found ${challenges.length} challenges in database`);
    }

    // Check friendships
    console.log("\n👫 Checking friendships...");
    const { data: friendships, error: friendshipsError } = await supabase
      .from("friendships")
      .select("id, user_id, friend_id, status")
      .order("created_at", { ascending: false });

    if (friendshipsError) {
      console.error(
        "   ❌ Error fetching friendships:",
        friendshipsError.message
      );
    } else {
      console.log(`   📊 Found ${friendships.length} friendships in database`);
    }

    // Summary
    console.log("\n📋 Database Summary:");
    console.log(`   - Users: ${users?.length || 0}`);
    console.log(`   - Habits: ${habits?.length || 0}`);
    console.log(`   - Progress entries: ${progress?.length || 0}`);
    console.log(`   - Challenges: ${challenges?.length || 0}`);
    console.log(`   - Friendships: ${friendships?.length || 0}`);

    if (users && users.length > 0) {
      console.log("\n✅ Database is populated and ready for testing!");
      console.log("\n🔑 You can use these existing users to test your app:");
      users.slice(0, 3).forEach((user, index) => {
        console.log(
          `   ${index + 1}. ${user.name} (${
            user.email
          }) - Password: password123`
        );
      });
    } else {
      console.log(
        "\n⚠️  Database is empty. You may need to populate it manually."
      );
    }
  } catch (error) {
    console.error("❌ Error checking database:", error);
  }
}

// Run the script
checkDatabaseStatus().catch(console.error);
