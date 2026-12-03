/**
 * Environment variable validation at startup.
 * Runs on server initialization to ensure all required configuration is present.
 * Throws an error if any required environment variables are missing.
 */

interface EnvConfig {
  required: string[];
  optional: string[];
}

const ENV_CONFIG: EnvConfig = {
  required: [
    "DATABASE_URL",
    "WHISPERS_LIVE_INTAKE_ENABLED",
  ],
  optional: [
    "DATABASE_URL_UNPOOLED",
    "WHISPERS_PARTNER_DEMO_REAL_INTAKE_ENABLED",
    "WHISPERS_PILOT_TESTER_IDS",
    "NEON_AUTH_BASE_URL",
    "NEON_AUTH_JWKS_URL",
    "SENTRY_DSN",
    "ENVIRONMENT",
  ],
};

export class EnvValidationError extends Error {
  constructor(
    public readonly missingVars: string[],
    public readonly invalidVars: { [key: string]: string }
  ) {
    const message = [
      "Environment variable validation failed:",
      missingVars.length > 0 ? `Missing required: ${missingVars.join(", ")}` : "",
      Object.keys(invalidVars).length > 0 ? `Invalid values: ${JSON.stringify(invalidVars)}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    super(message);
    this.name = "EnvValidationError";
  }
}

export function validateEnvironment(): void {
  const missingVars: string[] = [];
  const invalidVars: { [key: string]: string } = {};

  // Check required variables
  for (const varName of ENV_CONFIG.required) {
    const value = process.env[varName];

    if (value === undefined || value === "") {
      missingVars.push(varName);
      continue;
    }

    // Validate specific variables
    if (varName === "WHISPERS_LIVE_INTAKE_ENABLED" && !["true", "false"].includes(value)) {
      invalidVars[varName] = `Must be "true" or "false", got "${value}"`;
    }

    if (varName === "DATABASE_URL" && !value.startsWith("postgres://")) {
      invalidVars[varName] = "Must be a valid PostgreSQL connection string";
    }
  }

  // Log optional variables if present
  const optionalPresent = ENV_CONFIG.optional.filter((v) => process.env[v]);
  if (optionalPresent.length > 0) {
    console.log(`Optional environment variables configured: ${optionalPresent.join(", ")}`);
  }

  if (missingVars.length > 0 || Object.keys(invalidVars).length > 0) {
    throw new EnvValidationError(missingVars, invalidVars);
  }

  console.log("✓ All required environment variables are configured");
}

/**
 * Call this once on server startup, before creating the database connection
 */
export function ensureEnvironment(): void {
  try {
    validateEnvironment();
  } catch (error) {
    console.error("Failed to start server: environment validation failed");
    console.error(error);
    process.exit(1);
  }
}
