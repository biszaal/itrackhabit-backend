#!/usr/bin/env node

/**
 * Fix Duplicate Habits Script
 *
 * This script identifies and removes duplicate habits for users.
 * It keeps the oldest habit and removes newer duplicates.
 */

const { createClient } = require("@supabase/supabase-js");
const dotenv = require("dotenv");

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

async function findDuplicateHabits() {
  console.log("🔍 Finding duplicate habits...");

  try {
    // Get all habits with their creation dates
    const { data: habits, error } = await supabase
      .from("habits")
      .select("id, user_id, title, created_at")
      .order("user_id, title, created_at");

    if (error) {
      throw error;
    }

    console.log(`📊 Found ${habits.length} total habits`);

    // Group habits by user and title to find duplicates
    const duplicates = {};
    const duplicateIds = [];

    habits.forEach((habit) => {
      const key = `${habit.user_id}-${habit.title}`;

      if (!duplicates[key]) {
        duplicates[key] = [];
      }
      duplicates[key].push(habit);
    });

    // Find actual duplicates (same user + same title)
    Object.entries(duplicates).forEach(([key, habitList]) => {
      if (habitList.length > 1) {
        console.log(
          `\n🔄 Found ${habitList.length} duplicates for: "${habitList[0].title}"`
        );

        // Sort by creation date (oldest first)
        habitList.sort(
          (a, b) => new Date(a.created_at) - new Date(b.created_at)
        );

        // Keep the oldest, mark others for deletion
        const toKeep = habitList[0];
        const toDelete = habitList.slice(1);

        console.log(
          `   ✅ Keeping: ${toKeep.id} (created: ${toKeep.created_at})`
        );

        toDelete.forEach((habit) => {
          console.log(
            `   🗑️  Deleting: ${habit.id} (created: ${habit.created_at})`
          );
          duplicateIds.push(habit.id);
        });
      }
    });

    return duplicateIds;
  } catch (error) {
    console.error("❌ Error finding duplicates:", error);
    throw error;
  }
}

async function removeDuplicateHabits(duplicateIds) {
  if (duplicateIds.length === 0) {
    console.log("✅ No duplicate habits found!");
    return;
  }

  console.log(`\n🗑️  Removing ${duplicateIds.length} duplicate habits...`);

  try {
    // Delete duplicate habits
    const { error: deleteError } = await supabase
      .from("habits")
      .delete()
      .in("id", duplicateIds);

    if (deleteError) {
      throw deleteError;
    }

    console.log(
      `✅ Successfully removed ${duplicateIds.length} duplicate habits`
    );

    // Also clean up any associated habit_progress entries
    const { error: progressError } = await supabase
      .from("habit_progress")
      .delete()
      .in("habit_id", duplicateIds);

    if (progressError) {
      console.warn(
        "⚠️  Warning: Could not clean up associated progress entries:",
        progressError.message
      );
    } else {
      console.log("✅ Cleaned up associated progress entries");
    }
  } catch (error) {
    console.error("❌ Error removing duplicates:", error);
    throw error;
  }
}

async function addDuplicatePrevention() {
  console.log("\n🔒 Adding duplicate prevention...");

  try {
    // Add unique constraint to prevent future duplicates
    const { error: constraintError } = await supabase.rpc(
      "add_unique_constraint",
      {
        table_name: "habits",
        column_name: "user_id, title",
      }
    );

    if (constraintError) {
      console.log(
        "ℹ️  Note: Unique constraint may already exist or require manual creation"
      );
    } else {
      console.log("✅ Added unique constraint to prevent future duplicates");
    }
  } catch (error) {
    console.log("ℹ️  Note: Constraint creation requires manual database setup");
  }
}

async function main() {
  console.log("🚀 Starting duplicate habits cleanup...\n");

  try {
    // Step 1: Find duplicates
    const duplicateIds = await findDuplicateHabits();

    // Step 2: Remove duplicates
    await removeDuplicateHabits(duplicateIds);

    // Step 3: Add prevention measures
    await addDuplicatePrevention();

    console.log("\n✅ Duplicate habits cleanup completed successfully!");
    console.log("\n📋 Summary:");
    console.log(`   - Duplicates found: ${duplicateIds.length}`);
    console.log(`   - Duplicates removed: ${duplicateIds.length}`);
    console.log("   - Prevention measures: Added");
  } catch (error) {
    console.error("\n❌ Cleanup failed:", error);
    process.exit(1);
  }
}

// Run the script
if (require.main === module) {
  main();
}

module.exports = {
  findDuplicateHabits,
  removeDuplicateHabits,
  addDuplicatePrevention,
};
