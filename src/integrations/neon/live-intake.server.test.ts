import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { neonDatabase } from "@/integrations/neon/database.server";
import {
  currentNeonIntakeStatus,
  liveIntakeReadiness,
  partnerDemoRealIntakeEnabled,
  requireNeonIntakeMode,
} from "@/integrations/neon/live-intake.server";

vi.mock("@/integrations/neon/database.server", () => ({ neonDatabase: vi.fn() }));

const mockedDatabase = vi.mocked(neonDatabase);

const STAGING_DIRECT = "ep-blue-thunder-bgfcd7v8.c-9.eu-central-1.aws.neon.tech";
const STAGING_POOLED = "ep-blue-thunder-bgfcd7v8-pooler.c-9.eu-central-1.aws.neon.tech";
// Production-like host: same region, no word "production". A substring check would accept it.
const PRODUCTION_LIKE = "ep-quiet-river-a1b2c3d4.c-9.eu-central-1.aws.neon.tech";

function connectionFor(host: string) {
  return `postgresql://tester:not-a-secret@${host}/neondb?sslmode=require`;
}

function mockRelease(rows: unknown[] | Error) {
  const sql = vi.fn(async () => {
    if (rows instanceof Error) throw rows;
    return rows;
  });
  mockedDatabase.mockReturnValue({
    begin: async (work: (tx: unknown) => Promise<unknown>) => work(sql),
  } as unknown as ReturnType<typeof neonDatabase>);
  return sql;
}

let savedDatabaseUrl: string | undefined;
let savedUnpooledUrl: string | undefined;
let errorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  savedDatabaseUrl = process.env["DATABASE_URL"];
  savedUnpooledUrl = process.env["DATABASE_URL_UNPOOLED"];
  delete process.env["DATABASE_URL"];
  delete process.env["DATABASE_URL_UNPOOLED"];
  mockedDatabase.mockReset();
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  errorSpy.mockRestore();
  if (savedDatabaseUrl === undefined) delete process.env["DATABASE_URL"];
  else process.env["DATABASE_URL"] = savedDatabaseUrl;
  if (savedUnpooledUrl === undefined) delete process.env["DATABASE_URL_UNPOOLED"];
  else process.env["DATABASE_URL_UNPOOLED"] = savedUnpooledUrl;
});

function enablePartnerDemo(databaseUrl: string | undefined, testers = "tester-one") {
  vi.stubEnv("WHISPERS_PARTNER_DEMO_REAL_INTAKE_ENABLED", "true");
  vi.stubEnv("WHISPERS_PILOT_TESTER_IDS", testers);
  if (databaseUrl !== undefined) vi.stubEnv("DATABASE_URL", databaseUrl);
}

describe("partner demo host check", () => {
  it("is off when the flag is unset", () => {
    vi.stubEnv("DATABASE_URL", connectionFor(STAGING_DIRECT));
    vi.stubEnv("WHISPERS_PILOT_TESTER_IDS", "tester-one");
    expect(partnerDemoRealIntakeEnabled()).toBe(false);
  });

  it("is on for one tester on the staging direct host", () => {
    enablePartnerDemo(connectionFor(STAGING_DIRECT));
    expect(partnerDemoRealIntakeEnabled()).toBe(true);
  });

  it("is on for one tester on the staging pooled host", () => {
    enablePartnerDemo(connectionFor(STAGING_POOLED));
    expect(partnerDemoRealIntakeEnabled()).toBe(true);
  });

  it("is off for a production-like host, even with one tester", () => {
    enablePartnerDemo(connectionFor(PRODUCTION_LIKE));
    expect(partnerDemoRealIntakeEnabled()).toBe(false);
  });

  it("is off with zero testers", () => {
    enablePartnerDemo(connectionFor(STAGING_DIRECT), "");
    expect(partnerDemoRealIntakeEnabled()).toBe(false);
  });

  it("is off with two testers", () => {
    enablePartnerDemo(connectionFor(STAGING_DIRECT), "tester-one,tester-two");
    expect(partnerDemoRealIntakeEnabled()).toBe(false);
  });

  it("is off for an empty or invalid URL, and never logs the URL", () => {
    const invalid = "not a url with secrets tester:hunter2";
    enablePartnerDemo(invalid);
    expect(partnerDemoRealIntakeEnabled()).toBe(false);
    vi.stubEnv("DATABASE_URL", "");
    expect(partnerDemoRealIntakeEnabled()).toBe(false);
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain("hunter2");
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("falls back to DATABASE_URL_UNPOOLED when DATABASE_URL is unset", () => {
    vi.stubEnv("WHISPERS_PARTNER_DEMO_REAL_INTAKE_ENABLED", "true");
    vi.stubEnv("WHISPERS_PILOT_TESTER_IDS", "tester-one");
    vi.stubEnv("DATABASE_URL_UNPOOLED", connectionFor(STAGING_DIRECT));
    expect(partnerDemoRealIntakeEnabled()).toBe(true);
  });
});

describe("live intake readiness", () => {
  it("returns server_enable_flag without touching the database when the flag is unset", async () => {
    const result = await liveIntakeReadiness();
    expect(result.missing).toEqual(["server_enable_flag"]);
    expect(result.ready).toBe(false);
    expect(mockedDatabase).not.toHaveBeenCalled();
  });

  it("reports real mode when the database switch is on", async () => {
    vi.stubEnv("WHISPERS_LIVE_INTAKE_ENABLED", "true");
    mockRelease([{ live_intake: true }]);
    const result = await liveIntakeReadiness();
    expect(result).toMatchObject({ ready: true, enabled: true, missing: [] });
    expect(await currentNeonIntakeStatus()).toEqual({ mode: "real", partnerDemo: false });
  });

  it("reports fictional mode when the database switch is off", async () => {
    vi.stubEnv("WHISPERS_LIVE_INTAKE_ENABLED", "true");
    mockRelease([{ live_intake: false }]);
    const result = await liveIntakeReadiness();
    expect(result).toMatchObject({ ready: true, enabled: false });
    expect(await currentNeonIntakeStatus()).toEqual({ mode: "fictional", partnerDemo: false });
  });

  it("treats a missing release row as not enabled and logs one warning", async () => {
    vi.stubEnv("WHISPERS_LIVE_INTAKE_ENABLED", "true");
    mockRelease([]);
    const result = await liveIntakeReadiness();
    expect(result).toMatchObject({ ready: false, enabled: false, missing: ["release_state_missing"] });
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(String(errorSpy.mock.calls[0]?.[0])).toContain('"severity":"warning"');
  });

  it("calls the database exactly once and fails closed when it throws", async () => {
    vi.stubEnv("WHISPERS_LIVE_INTAKE_ENABLED", "true");
    const failure = Object.assign(new Error("connection refused"), { code: "ECONNREFUSED" });
    mockRelease(failure);
    const result = await liveIntakeReadiness();
    expect(mockedDatabase).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ ready: false, enabled: false, missing: ["release_state_unavailable"] });
    const logged = String(errorSpy.mock.calls[0]?.[0]);
    expect(logged).toContain('"severity":"critical"');
    expect(logged).toContain('"code":"ECONNREFUSED"');
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });
});

describe("intake status for the partner demo", () => {
  it("is real on the staging host with the flag unset", async () => {
    enablePartnerDemo(connectionFor(STAGING_DIRECT));
    expect(await currentNeonIntakeStatus()).toEqual({ mode: "real", partnerDemo: true });
  });

  it("is fictional on the production-like host with the flag unset", async () => {
    enablePartnerDemo(connectionFor(PRODUCTION_LIKE));
    expect(await currentNeonIntakeStatus()).toEqual({ mode: "fictional", partnerDemo: false });
  });
});

describe("requireNeonIntakeMode", () => {
  it("accepts fictional submissions while intake is closed", async () => {
    await expect(requireNeonIntakeMode(true)).resolves.toBe("fictional");
  });

  it("refuses a fictional submission when real intake is active", async () => {
    enablePartnerDemo(connectionFor(STAGING_DIRECT));
    await expect(requireNeonIntakeMode(true)).rejects.toThrow(/Real intake is active/);
  });

  it("refuses a real submission while intake is closed", async () => {
    await expect(requireNeonIntakeMode(false)).rejects.toThrow(/Real intake is closed/);
  });
});
