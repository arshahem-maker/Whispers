import { neonDatabase } from "./database.server";
import { logDatabaseError } from "./error-logging.server";

// Exact hosts only. This list must match scripts/staging-target.mjs. A substring
// test is not safe: Neon hostnames never contain "production", so a loose match
// would also accept the production database.
const stagingDatabaseHosts = new Set([
  "ep-blue-thunder-bgfcd7v8.c-9.eu-central-1.aws.neon.tech",
  "ep-blue-thunder-bgfcd7v8-pooler.c-9.eu-central-1.aws.neon.tech",
]);

// Returns only the hostname. The connection string itself is never logged.
function configuredDatabaseHost(): string | undefined {
  const connection = process.env["WHISPERS_RUNTIME_DATABASE_URL"] ?? process.env["DATABASE_URL"] ?? process.env["DATABASE_URL_UNPOOLED"];
  if (!connection) return undefined;
  try {
    return new URL(connection).hostname;
  } catch {
    return undefined;
  }
}

export function partnerDemoRealIntakeEnabled() {
  if (process.env["WHISPERS_PARTNER_DEMO_REAL_INTAKE_ENABLED"] !== "true") return false;
  const testers = (process.env["WHISPERS_PILOT_TESTER_IDS"] ?? "").split(",").map((id) => id.trim()).filter(Boolean);
  if (testers.length !== 1) return false;
  const host = configuredDatabaseHost();
  return host !== undefined && stagingDatabaseHosts.has(host);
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
    return await neonDatabase().begin(async (sql) => {
      const [release] = await sql<ReleaseRow[]>`
        select live_intake from public.whispers_release where id='pilot'
      `;

      if (!release) {
        logDatabaseError("whispers_release row not found", "liveIntakeReadiness", { severity: "warning" });
        return {
          ready: false,
          enabled: false,
          partnerDemo: partnerDemoRealIntakeEnabled(),
          missing: ["release_state_missing"] as string[],
        };
      }

      return {
        ready: true,
        enabled: release?.live_intake === true,
        partnerDemo: partnerDemoRealIntakeEnabled(),
        missing: [] as string[],
      };
    });
  } catch (error) {
    // Missing schema or unavailable database must never be interpreted as approval.
    logDatabaseError(
      error instanceof Error ? error : new Error(String(error)),
      "liveIntakeReadiness_failed",
      { severity: "critical" },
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
