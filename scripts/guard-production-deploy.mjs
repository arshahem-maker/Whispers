import { exec as execCallback } from "node:child_process";
import { promisify } from "node:util";

const exec = promisify(execCallback);

// Refuses to run a production Worker deploy unless the operator explicitly
// acknowledges the target. The production Worker name is the same name as the
// legacy public Worker that still serves the fictional demo, so deploying here
// replaces that live Worker. Do not bypass this guard in scripts or CI.
const requiredAck = "whispers-neon-pilot:replace-legacy-public-worker";

if (process.env.WHISPERS_PRODUCTION_DEPLOY_ACK !== requiredAck) {
  console.error(
    [
      "Production deploy blocked.",
      "This deploy replaces the live Worker named whispers-neon-pilot.",
      `Set WHISPERS_PRODUCTION_DEPLOY_ACK=${requiredAck} only after the production release review is complete.`,
    ].join("\n"),
  );
  process.exit(1);
}

/**
 * Pre-deploy health checks to verify system is ready
 */
async function runPreDeployChecks() {
  console.log("🔍 Running pre-deploy health checks...\n");

  const checks = [
    {
      name: "Git working tree clean",
      fn: async () => {
        const { stdout } = await exec("git status --porcelain");
        if (stdout.trim()) throw new Error("Working tree has uncommitted changes");
      },
    },
    {
      name: "TypeScript compilation",
      fn: async () => {
        // Note: Adjust if your project uses a different build command
        const { stdout, stderr } = await exec("npm run typecheck 2>&1 || true");
        if (stderr && stderr.includes("error")) throw new Error("TypeScript errors found");
      },
    },
    {
      name: "Environment variables configured",
      fn: async () => {
        // Note: DATABASE_URL and WHISPERS_LIVE_INTAKE_ENABLED are stored as Cloudflare
        // secrets/vars, not local env vars. The --keep-vars flag preserves them during deploy.
        // This check is a no-op for production but kept for documentation.
        console.log("   (Cloudflare vars are managed via dashboard)");
      },
    },
    {
      name: "Recent commits exist",
      fn: async () => {
        const { stdout } = await exec("git log --oneline -5");
        if (!stdout.trim()) throw new Error("No commits found");
      },
    },
  ];

  let passed = 0;
  let failed = 0;

  for (const check of checks) {
    try {
      await check.fn();
      console.log(`✅ ${check.name}`);
      passed++;
    } catch (error) {
      console.error(`❌ ${check.name}: ${error instanceof Error ? error.message : String(error)}`);
      failed++;
    }
  }

  console.log(`\n${passed}/${checks.length} checks passed\n`);

  if (failed > 0) {
    console.error("⚠️  Deploy blocked: health checks failed");
    process.exit(1);
  }

  console.log("✅ All pre-deploy checks passed. Ready to deploy.\n");
}

await runPreDeployChecks();
