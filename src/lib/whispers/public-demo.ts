/** Public, browser-only demonstration. This Worker Preview has no Neon bindings. */
export const PUBLIC_DEMO_URL = "https://owner-demo-whispers-neon-pilot.whispers-by-arsh.workers.dev";

/** Keep public production traffic on the fictional demo while preserving the restricted staging pilot. */
export const PUBLIC_PRODUCTION_DEMO_ONLY = import.meta.env.MODE === "production";
