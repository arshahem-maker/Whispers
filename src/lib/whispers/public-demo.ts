/** Public, browser-only demonstration. This Worker Preview has no Neon bindings. */
export const PUBLIC_DEMO_URL = "https://owner-demo-whispers-neon-pilot.whispers-by-arsh.workers.dev";

/** Public synthetic-only Neon write demonstration hosted on the isolated staging Worker. */
export const PUBLIC_NEON_DEMO_URL = "https://staging-neon-whispers-neon-pilot.whispers-by-arsh.workers.dev/neon-demo";

/**
 * Production shows only the fictional demonstration unless the build sets
 * VITE_WHISPERS_REAL_INTAKE_OPEN=true. The flag is set only by the deliberate
 * production deploy that opens real intake. Any other production build stays closed.
 */
export function productionDemoOnly(mode: string | undefined, realIntakeOpen: string | undefined): boolean {
  return mode === "production" && realIntakeOpen !== "true";
}

export const PUBLIC_PRODUCTION_DEMO_ONLY = productionDemoOnly(
  import.meta.env.MODE,
  import.meta.env["VITE_WHISPERS_REAL_INTAKE_OPEN"],
);
