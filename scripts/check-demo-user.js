#!/usr/bin/env node

/**
 * Check Demo User Status
 *
 * This script checks if the demo user already exists and provides
 * the credentials for App Store testing.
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

async function checkDemoUser() {
  console.log("🔍 Checking for demo user...");

  try {
    // Check if demo user exists in users table
    const { data: users, error: usersError } = await supabase
      .from("users")
      .select("id, email, name, subscription_status")
      .eq("email", "demo@itrackhabit.com");

    if (usersError) {
      console.error("❌ Error checking users:", usersError.message);
      return;
    }

    if (users && users.length > 0) {
      const demoUser = users[0];
      console.log("✅ Demo user found!");
      console.log(`   Name: ${demoUser.name}`);
      console.log(`   Email: ${demoUser.email}`);
      console.log(`   Status: ${demoUser.subscription_status}`);

      // Check for demo habits
      const { data: habits, error: habitsError } = await supabase
        .from("habits")
        .select("id, title, frequency, target_value, unit")
        .eq("user_id", demoUser.id);

      if (habitsError) {
        console.warn("⚠️  Error checking habits:", habitsError.message);
      } else {
        console.log(`\n📊 Demo user has ${habits.length} habits:`);
        habits.forEach((habit, index) => {
          console.log(
            `   ${index + 1}. ${habit.title} (${habit.frequency}, ${
              habit.target_value
            } ${habit.unit})`
          );
        });
      }

      // Check for demo progress
      const { data: progress, error: progressError } = await supabase
        .from("habit_progress")
        .select("id, habit_id, date, status")
        .eq("user_id", demoUser.id);

      if (progressError) {
        console.warn("⚠️  Error checking progress:", progressError.message);
      } else {
        console.log(`\n📈 Demo user has ${progress.length} progress entries`);
      }

      console.log("\n🔑 Demo User Credentials for App Store:");
      console.log(`   Email: ${demoUser.email}`);
      console.log(`   Password: DemoUser123`);
      console.log(`   Status: ${demoUser.subscription_status}`);

      console.log("\n✅ Demo user is ready for App Store testing!");
      console.log(
        "📱 Apple reviewers can use these credentials to test your app."
      );
    } else {
      console.log("❌ Demo user not found.");
      console.log("Run 'npm run create-demo-user' to create the demo user.");
    }
  } catch (error) {
    console.error("❌ Error checking demo user:", error.message);
  }
}

// Run the script
checkDemoUser().catch(console.error);
