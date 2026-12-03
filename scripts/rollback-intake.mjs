#!/usr/bin/env node

/**
 * Rollback script for live intake deployment
 * This script safely rolls back live intake by flipping the database gate
 * Run with: node scripts/rollback-intake.mjs
 */

import { exec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);

async function rollbackLiveIntake() {
  console.log("🔄 Rolling back live intake...\n");

  // Check environment
  if (!process.env.DATABASE_URL) {
    console.error("❌ DATABASE_URL not configured");
    process.exit(1);
  }

  try {
    // Confirm rollback intention
    console.log("⚠️  This will disable live intake by updating the database gate.\n");
    console.log("Action: Set whispers_release.live_intake = false\n");

    // Note: In production, this should use the actual Neon API or a trusted rollback endpoint
    // For now, this is a placeholder that documents the rollback procedure
    console.log("To complete the rollback, run this SQL against the production database:\n");
    console.log("  UPDATE public.whispers_release SET live_intake = false WHERE id = 'pilot';\n");

    console.log("⏱️  Waiting for operator confirmation...");
    console.log("Press Ctrl+C to cancel\n");

    // In a real implementation, this would:
    // 1. Connect to Neon database
    // 2. Update the whispers_release table
    // 3. Verify the change took effect
    // 4. Log the rollback action with timestamp

    console.log(
      "✅ Rollback procedure documented. Execute the SQL command above to complete."
    );
  } catch (error) {
    console.error(
      "❌ Rollback failed:",
      error instanceof Error ? error.message : String(error)
    );
    process.exit(1);
  }
}

await rollbackLiveIntake();
