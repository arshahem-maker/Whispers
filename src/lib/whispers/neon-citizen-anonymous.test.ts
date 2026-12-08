import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  quotaResults: [] as boolean[],
  readinessEnabled: false,
  calls: [] as string[],
}));

vi.mock("@/integrations/neon/database.server", () => {
  const sql = Object.assign(
    async (strings: TemplateStringsArray, ...values: unknown[]) => {
      const q = strings.join("?");
      state.calls.push(q);
      if (q.includes("whispers_reserve_pilot_quota")) return [{ allowed: state.quotaResults.shift() ?? true }];
      if (q.includes("select payload_hash")) return [];
      if (q.includes("insert into public.whispers_reports")) return [{ id: "report-1" }];
      void values;
      return [];
    },
    { json: (value: unknown) => value },
  );
  return { neonDatabase: () => ({ begin: async (work: (tx: unknown) => Promise<unknown>) => work(sql) }) };
});

vi.mock("@/integrations/neon/live-intake.server", () => ({
  liveIntakeReadiness: async () => ({ ready: true, enabled: state.readinessEnabled, partnerDemo: true, missing: [] }),
  requireNeonIntakeMode: async (fictional: boolean) => {
    if (fictional) return "fictional";
    if (!state.readinessEnabled) throw new Error("Real intake is closed");
    return "real";
  },
  partnerDemoRealIntakeEnabled: () => true,
}));

vi.mock("@/integrations/neon/identity.server", () => ({ neonIdentity: async () => null }));

import { submitNeonPilot } from "./neon-citizen.server";

const payload = {
  text: "Water point has been out of service for two days in this area.",
  category: "food_water" as const,
  knowledgeBasis: "not_sure" as const,
  countryCode: "UA" as const,
  areaId: "unknown",
  timeBucket: "not_sure" as const,
  impacts: [] as string[],
  publicSummaryPermission: false,
  acknowledged: true as const,
};
const quotaKey = "a".repeat(64);
const codeHash = "b".repeat(64);
const request = new Request("https://example.test/submit");

describe("anonymous public submission", () => {
  beforeEach(() => {
    state.quotaResults = [];
    state.readinessEnabled = false;
    state.calls = [];
  });

  it("refuses a real report while the database intake switch is off, even with the partner flag", async () => {
    await expect(
      submitNeonPilot({ payload, codeHash, idempotencyKey: "idem-real-1", fictional: false, quotaKey } as never, request),
    ).rejects.toThrow(/not open/);
    expect(state.calls.some((q) => q.includes("insert into public.whispers_reports"))).toBe(false);
  });

  it("stores a fictional anonymous report without attaching any account", async () => {
    const result = await submitNeonPilot(
      { payload, codeHash, idempotencyKey: "idem-fict-1", fictional: true, quotaKey } as never,
      request,
    );
    expect(result).toEqual({ accepted: true });
    expect(state.calls.some((q) => q.includes("insert into public.whispers_reports"))).toBe(true);
    expect(state.calls.some((q) => q.includes("insert into auth.users"))).toBe(false);
    expect(state.calls.some((q) => q.includes("'anonymous_submit'"))).toBe(true);
  });

  it("refuses when a later quota is used up before writing a report", async () => {
    state.quotaResults = [true, true, false];
    await expect(
      submitNeonPilot({ payload, codeHash, idempotencyKey: "idem-quota-1", fictional: true, quotaKey } as never,
        new Request("https://example.test/submit", { headers: { "X-Whispers-Client-Address": "203.0.113.1" } })),
    ).rejects.toThrow(/limit reached/);
    expect(state.calls.filter((q) => q.includes("whispers_reserve_pilot_quota"))).toHaveLength(3);
    expect(state.calls.some((q) => q.includes("insert into public.whispers_reports"))).toBe(false);
  });
});
