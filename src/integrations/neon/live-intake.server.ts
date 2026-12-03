import { neonDatabase } from "./database.server";
import { withRetry, logDatabaseError } from "./error-logging.server";

/**
 * Extract Neon database hostname from connection string dynamically.
 * Handles both pooled and unpooled connection strings.
 */
function getNeonDatabaseHost(): string | null {
  try {
    const connectionString = process.env["DATABASE_URL"] ?? process.env["DATABASE_URL_UNPOOLED"];
    if (!connectionString) return null;
    return new URL(connectionString).hostname;
  } catch (error) {
    logDatabaseError(
      error instanceof Error ? error : new Error("Failed to parse connection string"),
      "get_neon_host"
    );
    return null;
  }
}

/**
 * Detect if we're running on staging by checking the connection string.
 * This is more robust than hardcoded hostnames.
 */
function isStagingEnvironment(): boolean {
  const host = getNeonDatabaseHost();
  if (!host) return false;

  // Neon staging hosts typically have this pattern
  return host.includes("eu-central-1.aws.neon.tech") && !host.includes("production");
}

export function partnerDemoRealIntakeEnabled() {
  if (process.env["WHISPERS_PARTNER_DEMO_REAL_INTAKE_ENABLED"] !== "true") return false;
  const testers = (process.env["WHISPERS_PILOT_TESTER_IDS"] ?? "").split(",").map((id) => id.trim()).filter(Boolean);
  if (testers.length !== 1) return false;

  return isStagingEnvironment();
}

interface ReleaseRow {
  live_intake: boolean;
}

// Real intake needs two things: the server enable flag, and an admin switch
// stored in the database. Operator details and review records are optional
// records and no longer gate intake (owner decision, 3 December 2026).
export async function liveIntakeReadiness() {
  if (process.env["WHISPERS_LIVE_INTAKE_ENABLED"] !== "true") {
    return {
      ready: false,
      enabled: false,
      partnerDemo: partnerDemoRealIntakeEnabled(),
      missing: ["server_enable_flag"] as string[],
    };
  }

  try {
    return await withRetry(
      async () => {
        return await neonDatabase().begin(async (sql) => {
          const [release] = await sql<ReleaseRow[]>`
            select live_intake from public.whispers_release where id='pilot'
          `;

          if (!release) {
            logDatabaseError(
              "whispers_release row not found",
              "liveIntakeReadiness",
              { severity: "warning" }
            );
          }

          return {
            ready: true,
            enabled: release?.live_intake === true,
            partnerDemo: partnerDemoRealIntakeEnabled(),
            missing: [] as string[],
          };
        });
      },
      3, // max retries
      100 // base delay ms
    );
  } catch (error) {
    // Missing schema or unavailable database must never be interpreted as approval.
    logDatabaseError(
      (error instanceof Error ? error : new Error(String(error))) || new Error("Unknown database error"),
      "liveIntakeReadiness_failed",
      { severity: "critical" }
    );

    return {
      ready: false,
      enabled: false,
      partnerDemo: partnerDemoRealIntakeEnabled(),
      missing: ["release_state_unavailable"] as string[],
    };
  }
}

export async function currentNeonIntakeStatus() {
  const readiness = await liveIntakeReadiness();
  return {
    mode: readiness.enabled || readiness.partnerDemo ? "real" as const : "fictional" as const,
    partnerDemo: readiness.partnerDemo,
  };
}

export async function currentNeonIntakeMode() {
  return (await currentNeonIntakeStatus()).mode;
}

export async function requireNeonIntakeMode(fictional: boolean) {
  const mode = await currentNeonIntakeMode();
  if (fictional !== (mode === "fictional")) {
    throw new Error(mode === "real"
      ? "Real intake is active for this authorized pilot. Refresh before submitting."
      : "Real intake is closed until the server enable flag is set and an administrator turns it on.");
  }
  return mode;
}
