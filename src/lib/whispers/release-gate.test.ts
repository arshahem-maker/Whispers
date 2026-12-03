import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { releaseReviewKinds, neonInvitationCommandSchema } from "./staff-invitations";
import { neonDatabase } from "@/integrations/neon/database.server";
import { liveIntakeReadiness } from "@/integrations/neon/live-intake.server";

vi.mock("@/integrations/neon/database.server", () => ({ neonDatabase: vi.fn() }));

const mockedDatabase = vi.mocked(neonDatabase);

function mockReleaseRow(rows: unknown[] | Error) {
  const sql = vi.fn(async () => {
    if (rows instanceof Error) throw rows;
    return rows;
  });
  mockedDatabase.mockReturnValue({
    begin: async (work: (tx: unknown) => Promise<unknown>) => work(sql),
  } as unknown as ReturnType<typeof neonDatabase>);
}

describe("release review kinds", () => {
  it("lists the recordable review kinds, none of which gate intake", () => {
    expect([...releaseReviewKinds]).toEqual(["security", "legal", "safeguarding", "operations"]);
  });

  it("refuses a translation review record, since machine translation needs no human review", () => {
    const parsed = neonInvitationCommandSchema.safeParse({
      action: "release_review",
      kind: "translation",
      reference: "reference text long enough",
      completed: true,
    });
    expect(parsed.success).toBe(false);
  });

  it("accepts each recordable review kind", () => {
    for (const kind of releaseReviewKinds) {
      const parsed = neonInvitationCommandSchema.safeParse({
        action: "release_review",
        kind,
        reference: "reference text long enough",
        completed: true,
      });
      expect(parsed.success).toBe(true);
    }
  });
});

describe("liveIntakeReadiness", () => {
  const saved = { ...process.env };

  beforeEach(() => {
    mockedDatabase.mockReset();
  });

  afterEach(() => {
    process.env = { ...saved };
  });

  it("is not ready without the server enable flag, whatever the database holds", async () => {
    process.env["WHISPERS_LIVE_INTAKE_ENABLED"] = "false";
    mockReleaseRow([{ live_intake: true }]);
    const readiness = await liveIntakeReadiness();
    expect(readiness.ready).toBe(false);
    expect(readiness.enabled).toBe(false);
    expect(readiness.missing).toEqual(["server_enable_flag"]);
  });

  it("is ready with the flag set and no operator, reviews or second reviewer", async () => {
    process.env["WHISPERS_LIVE_INTAKE_ENABLED"] = "true";
    mockReleaseRow([]);
    const readiness = await liveIntakeReadiness();
    expect(readiness.ready).toBe(true);
    expect(readiness.missing).toEqual([]);
    expect(readiness.enabled).toBe(false);
  });

  it("is enabled only when the stored intake switch is on", async () => {
    process.env["WHISPERS_LIVE_INTAKE_ENABLED"] = "true";
    mockReleaseRow([{ live_intake: true }]);
    const readiness = await liveIntakeReadiness();
    expect(readiness.enabled).toBe(true);
  });

  it("treats an unavailable database as not ready, never as approval", async () => {
    process.env["WHISPERS_LIVE_INTAKE_ENABLED"] = "true";
    mockReleaseRow(new Error("database unavailable"));
    const readiness = await liveIntakeReadiness();
    expect(readiness.ready).toBe(false);
    expect(readiness.enabled).toBe(false);
    expect(readiness.missing).toEqual(["release_state_unavailable"]);
  });
});
