import { neonDatabase } from "@/integrations/neon/database.server";
import type { z } from "zod";
import { publicNeonDemoSchema } from "./pilot-schema";

type Scenario = z.infer<typeof publicNeonDemoSchema>["scenario"];

export async function submitNeonPublicDemo(scenario: Scenario, quotaKey: string) {
  if (process.env["WHISPERS_PUBLIC_DEMO_ENABLED"] !== "true") {
    throw new Error("Public Neon demo submissions are disabled.");
  }
  if (!/^[0-9a-f]{64}$/.test(quotaKey)) throw new Error("Invalid quota key.");

  const db = neonDatabase();
  const accepted = await db.begin(async (sql) => {
    await sql`delete from public.whispers_public_demo_submissions where expires_at <= now()`;
    const [perClient] = await sql<{ allowed: boolean }[]>`
      select public.whispers_reserve_pilot_quota(${"intake:public-demo:" + quotaKey}, 5, 3600) as allowed
    `;
    if (!perClient?.allowed) return false;
    const [global] = await sql<{ allowed: boolean }[]>`
      select public.whispers_reserve_pilot_quota('intake:public-demo:global', 100, 3600) as allowed
    `;
    if (!global?.allowed) return false;
    const [saved] = await sql<{ id: string; expires_at: Date }[]>`
      insert into public.whispers_public_demo_submissions (scenario)
      values (${scenario}) returning id, expires_at
    `;
    return saved ? { id: saved.id, expiresAt: saved.expires_at.toISOString() } : false;
  });
  if (!accepted) throw new Error("Public demo limit reached.");
  return { accepted: true as const, receipt: accepted.id.slice(0, 8), expiresAt: accepted.expiresAt };
}
