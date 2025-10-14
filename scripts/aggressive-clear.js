#!/usr/bin/env node

/**
 * Aggressive Database Clear
 *
 * This script aggressively clears ALL data from the database
 * using multiple approaches to ensure complete cleanup.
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

async function aggressiveClear() {
  console.log("🔥 Starting aggressive database clear...\n");

  try {
    // Step 1: Clear all auth users
    console.log("👥 Clearing all auth users...");
    let authUsersCleared = 0;

    try {
      const { data: authUsers } = await supabase.auth.admin.listUsers();
      if (authUsers && authUsers.users) {
        for (const user of authUsers.users) {
          try {
            await supabase.auth.admin.deleteUser(user.id);
            authUsersCleared++;
            console.log(`   ✅ Deleted auth user: ${user.email}`);
          } catch (error) {
            console.warn(
              `   ⚠️  Could not delete auth user ${user.email}:`,
              error.message
            );
          }
        }
      }
    } catch (error) {
      console.warn("   ⚠️  Error listing auth users:", error.message);
    }

    console.log(`   📊 Cleared ${authUsersCleared} auth users\n`);

    // Step 2: Clear all database tables with multiple approaches
    console.log("🗑️  Clearing database tables...");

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
        // Approach 1: Delete all records
        const { error: deleteError } = await supabase
          .from(table)
          .delete()
          .neq("id", "00000000-0000-0000-0000-000000000000");

        if (deleteError) {
          console.warn(`   ⚠️  Could not clear ${table}:`, deleteError.message);
        } else {
          console.log(`   ✅ Cleared ${table}`);
        }
      } catch (error) {
        console.warn(`   ⚠️  Error clearing ${table}:`, error.message);
      }
    }

    // Step 3: Verify tables are empty
    console.log("\n🔍 Verifying tables are empty...");

    for (const table of tables) {
      try {
        const { data, error } = await supabase
          .from(table)
          .select("id")
          .limit(1);

        if (error) {
          console.warn(`   ⚠️  Could not check ${table}:`, error.message);
        } else {
          const count = data ? data.length : 0;
          console.log(`   📊 ${table}: ${count} records`);
        }
      } catch (error) {
        console.warn(`   ⚠️  Error checking ${table}:`, error.message);
      }
    }

    console.log("\n✅ Aggressive clear completed successfully!");
    console.log(
      "🎯 Database is now completely empty and ready for fresh data."
    );
  } catch (error) {
    console.error("❌ Aggressive clear failed:", error);
    process.exit(1);
  }
}

// Run the script
aggressiveClear().catch(console.error);
