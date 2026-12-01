/** Public, browser-only demonstration. This Worker Preview has no Neon bindings. */
export const PUBLIC_DEMO_URL = "https://owner-demo-whispers-neon-pilot.whispers-by-arsh.workers.dev";

/** Public synthetic-only Neon write demonstration hosted on the isolated staging Worker. */
export const PUBLIC_NEON_DEMO_URL = "https://staging-neon-whispers-neon-pilot.whispers-by-arsh.workers.dev/neon-demo";

/** Keep public production traffic on the fictional demo while preserving the restricted staging pilot. */
export const PUBLIC_PRODUCTION_DEMO_ONLY = import.meta.env.MODE === "production";
