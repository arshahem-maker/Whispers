import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  // Declare your Neon services here
  preview: {
    realtime: true,
  },
  auth: true,
  buckets: { "whispers-private": {} },
  aiGateway: true,
  functions: {
    whispersapi: {
      name: "Whispers private backend",
      source: "./whispers-api.ts",
      env: {
        WHISPERS_BACKEND_SECRET: { value: process.env.WHISPERS_BACKEND_SECRET, required: true },
        WHISPERS_APP_ORIGIN: { value: process.env.WHISPERS_APP_ORIGIN, required: true },
        // Default closed. Real intake requires the matching database release gate.
        WHISPERS_LIVE_INTAKE_ENABLED: { value: process.env.WHISPERS_LIVE_INTAKE_ENABLED ?? "false", required: false },
        // Narrow, staging-host-checked partner demo. It never bypasses the tester allowlist.
        WHISPERS_PARTNER_DEMO_REAL_INTAKE_ENABLED: { value: process.env.WHISPERS_PARTNER_DEMO_REAL_INTAKE_ENABLED ?? "false", required: false },
        // Public demo writes only predefined fictional scenario IDs to an isolated, expiring table.
        WHISPERS_PUBLIC_DEMO_ENABLED: { value: process.env.WHISPERS_PUBLIC_DEMO_ENABLED ?? "false", required: false },
        // Staging-only allowlist. Missing means no connected pilot submissions
        // are accepted; production must not need this setting to provision.
        WHISPERS_PILOT_TESTER_IDS: { value: process.env.WHISPERS_PILOT_TESTER_IDS, required: false },
        // Error reports go to Sentry when set. Only operation names and error messages are sent.
        SENTRY_DSN: { value: process.env.SENTRY_DSN, required: false },
        // Runtime role connection string (migration 0018). Falls back to the platform DATABASE_URL when unset.
        WHISPERS_RUNTIME_DATABASE_URL: { value: process.env.WHISPERS_RUNTIME_DATABASE_URL, required: false },
      },
    },
    hello: { name: "Whispers database health", source: "./hello.ts" },
  },
  triggers: {
    "whispers-retention": {
      type: "schedule",
      function: "whispersapi",
      cron: "0 * * * *",
      functionPath: "/scheduled-retention",
    },
  },
  // Keep the named staging branch durable. Only short-lived dev branches expire.
  branch: (branch) => {
    if (branch.isDefault) {
      // Default branch: no overrides, uses project defaults
      return {};
    }
    if (branch.name === "staging") {
      // Staging is a persistent environment; do not apply a TTL.
      return {};
    }
    if (!branch.exists && branch.name.startsWith("dev-")) {
      // Short-lived development branches expire after one week.
      return { ttl: "7d" };
    }
    // Other branches use project defaults unless explicitly configured.
    return {};
  },
});
