// Kill switch for general real intake: switches whispers_release.live_intake off.
// It does NOT stop the single-account partner demo, which is controlled by
// WHISPERS_PARTNER_DEMO_REAL_INTAKE_ENABLED on the backend.
//
// Usage:
//   node --env-file=<ignored env file> scripts/rollback-intake.mjs --target staging|production [--apply]
//
// Without --apply this is a dry run that only reads the current value.
// The connection string is read from DATABASE_URL_UNPOOLED and is never printed.

import postgres from "postgres";
import { requireStagingTarget } from "./staging-target.mjs";

const productionBranchId = "br-cold-brook-bgwlm78b";
const args = process.argv.slice(2);

function fail(message, code = 2) {
  console.error(message);
  process.exit(code);
}

const targetIndex = args.indexOf("--target");
const target = targetIndex >= 0 ? args[targetIndex + 1] : undefined;
if (target !== "staging" && target !== "production") {
  fail("usage: node --env-file=<file> scripts/rollback-intake.mjs --target staging|production [--apply]");
}
const apply = args.includes("--apply");
for (const arg of args) {
  if (arg === "--apply" || arg === "--target" || arg === target) continue;
  fail(`unknown argument: ${arg}`);
}

const connection = process.env.DATABASE_URL_UNPOOLED;
if (!connection) fail("DATABASE_URL_UNPOOLED is required.");

let host;
try {
  host = new URL(connection).hostname;
} catch {
  fail("DATABASE_URL_UNPOOLED is not a valid URL.");
}

if (target === "staging") {
  try {
    requireStagingTarget("database", connection);
  } catch (error) {
    fail(error instanceof Error ? error.message : "Staging target check failed.");
  }
} else {
  const acknowledged =
    process.env.NEON_BRANCH === "production" &&
    process.env.NEON_BRANCH_ID === productionBranchId &&
    process.env.WHISPERS_INTAKE_ROLLBACK_ACK === productionBranchId &&
    host.endsWith(".neon.tech");
  if (!acknowledged) {
    fail(
      "Production rollback blocked: NEON_BRANCH=production, NEON_BRANCH_ID and " +
        "WHISPERS_INTAKE_ROLLBACK_ACK must match the production branch, and the host must be a Neon host.",
    );
  }
}

const sql = postgres(connection, { max: 1, ssl: host.endsWith(".neon.tech") ? "require" : undefined });
try {
  if (apply) {
    const rows = await sql.begin(async (tx) => tx`
      update public.whispers_release set live_intake = false where id = 'pilot' returning live_intake
    `);
    if (rows.length === 0) {
      console.error(`No whispers_release row 'pilot' on ${target}. Nothing changed.`);
      process.exitCode = 1;
    } else {
      console.log(`live_intake is now ${rows[0].live_intake} on ${target}.`);
    }
  } else {
    const rows = await sql`select live_intake from public.whispers_release where id = 'pilot'`;
    console.log(rows.length
      ? `Dry run: live_intake is ${rows[0].live_intake} on ${target}. Re-run with --apply to switch it off.`
      : `Dry run: no whispers_release row 'pilot' on ${target}.`);
  }
  console.log("Note: this does not stop the single-account partner demo (WHISPERS_PARTNER_DEMO_REAL_INTAKE_ENABLED on the backend).");
} catch (error) {
  console.error(`Rollback failed: ${error instanceof Error ? error.message : "unknown error"}`);
  process.exitCode = 1;
} finally {
  await sql.end();
}
