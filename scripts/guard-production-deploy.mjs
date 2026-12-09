import { execFile as execFileCallback } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";

const execFile = promisify(execFileCallback);

// Refuses to run a production Worker deploy unless the operator explicitly
// acknowledges the target. The production Worker name identifies the active
// public production service. This explicit acknowledgement confirms the operator intends to replace its
// current version. Do not bypass this guard in scripts or CI.
const requiredAck = "whispers-neon-pilot:replace-current-production-worker";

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

// Worker secrets that production must have before a deploy (names only).
const requiredSecrets = [
  "AWS_ACCESS_KEY_ID",
  "AWS_ENDPOINT_URL_S3",
  "AWS_REGION",
  "AWS_SECRET_ACCESS_KEY",
  "DATABASE_URL",
  "NEON_AUTH_BASE_URL",
  "NEON_AUTH_JWKS_URL",
  "WHISPERS_BACKEND_SECRET",
  "WHISPERS_BACKEND_URL",
  "WHISPERS_PILOT_BACKEND",
];

async function run(command, args) {
  const { stdout } = await execFile(command, args, { maxBuffer: 10 * 1024 * 1024 });
  return stdout.trim();
}

async function productionIntakeFlag() {
  if (process.env.VITE_WHISPERS_REAL_INTAKE_OPEN !== undefined) {
    return process.env.VITE_WHISPERS_REAL_INTAKE_OPEN;
  }
  const contents = await readFile(".env.production", "utf8");
  const entry = contents.match(/^\s*VITE_WHISPERS_REAL_INTAKE_OPEN\s*=\s*(.*?)\s*$/m);
  return entry?.[1]?.replace(/^(["'])(.*)\1$/, "$2");
}

const checks = [
  {
    name: "production public intake build flag is explicitly open",
    fn: async () => {
      if ((await productionIntakeFlag()) !== "true") {
        throw new Error("VITE_WHISPERS_REAL_INTAKE_OPEN must be true in the deploy environment or .env.production");
      }
    },
  },
  {
    name: "on main with a clean working tree",
    fn: async () => {
      const branch = await run("git", ["rev-parse", "--abbrev-ref", "HEAD"]);
      if (branch !== "main") throw new Error(`current branch is ${branch}, expected main`);
      if (await run("git", ["status", "--porcelain"])) throw new Error("working tree has uncommitted changes");
    },
  },
  {
    name: "HEAD equals origin/main",
    fn: async () => {
      await run("git", ["fetch", "--quiet", "origin", "main"]);
      const head = await run("git", ["rev-parse", "HEAD"]);
      const remote = await run("git", ["rev-parse", "origin/main"]);
      if (head !== remote) throw new Error(`HEAD ${head.slice(0, 7)} differs from origin/main ${remote.slice(0, 7)}`);
    },
  },
  {
    name: "CI passed for HEAD",
    fn: async () => {
      const sha = await run("git", ["rev-parse", "HEAD"]);
      const runs = JSON.parse(await run("gh", [
        "run", "list", "--commit", sha, "--workflow", "verify.yml", "--json", "status,conclusion,event",
      ]));
      const passed = runs.some((r) => r.event === "push" && r.status === "completed" && r.conclusion === "success");
      if (!passed) throw new Error("no completed, successful push run of verify.yml for this commit");
    },
  },
  {
    name: "typecheck passes",
    fn: async () => {
      await run("npm", ["run", "typecheck"]);
    },
  },
  {
    name: "production Worker secrets are present (names only)",
    fn: async () => {
      const secrets = JSON.parse(await run("npx", [
        "--yes", "wrangler@4.171.0", "secret", "list", "--config", "wrangler.production.jsonc", "--format", "json",
      ]));
      const present = new Set(secrets.map((s) => s.name));
      const missing = requiredSecrets.filter((name) => !present.has(name));
      if (missing.length) throw new Error(`missing Worker secrets: ${missing.join(", ")}`);
    },
  },
];

let failed = 0;
console.log("Pre-deploy checks for whispers-neon-pilot:\n");
for (const check of checks) {
  try {
    await check.fn();
    console.log(`PASS  ${check.name}`);
  } catch (error) {
    failed++;
    const detail = error instanceof Error ? error.message : String(error);
    console.error(`FAIL  ${check.name}: ${detail.split("\n")[0]}`);
  }
}

if (failed > 0) {
  console.error(`\nProduction deploy blocked: ${failed} of ${checks.length} checks failed.`);
  process.exit(1);
}
console.log(`\nAll ${checks.length} checks passed. Proceeding with the production deploy.`);
