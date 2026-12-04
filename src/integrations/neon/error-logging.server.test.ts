import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { logDatabaseError } from "@/integrations/neon/error-logging.server";

const FAKE_DSN = "https://fakepublickey0123@o0.ingest.us.sentry.io/42";

let errorSpy: ReturnType<typeof vi.spyOn>;
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  fetchMock = vi.fn(async () => new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  errorSpy.mockRestore();
});

describe("logDatabaseError", () => {
  it("writes one console line and sends nothing when no DSN is configured", () => {
    vi.stubEnv("SENTRY_DSN", "");
    logDatabaseError("boom", "test_op");
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends an event envelope to the project's endpoint with the public key", () => {
    vi.stubEnv("SENTRY_DSN", FAKE_DSN);
    logDatabaseError(new Error("connection refused"), "liveIntakeReadiness_failed", { severity: "critical" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://o0.ingest.us.sentry.io/api/42/envelope/");
    expect(String((init.headers as Record<string, string>)["X-Sentry-Auth"])).toContain("sentry_key=fakepublickey0123");
    const lines = String(init.body).split("\n");
    const event = JSON.parse(lines[2] ?? "{}");
    expect(event.level).toBe("fatal");
    expect(event.tags.operation).toBe("liveIntakeReadiness_failed");
    expect(event.message).toBe("connection refused");
  });

  it("redacts connection strings from the message before sending", () => {
    vi.stubEnv("SENTRY_DSN", FAKE_DSN);
    logDatabaseError("could not connect to postgresql://tester:hunter2@db.example.test/neondb", "op");
    const body = String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body);
    expect(body).not.toContain("hunter2");
    expect(body).not.toContain("postgresql://");
    expect(body).toContain("[redacted connection string]");
  });

  it("never throws when the send fails", async () => {
    vi.stubEnv("SENTRY_DSN", FAKE_DSN);
    fetchMock.mockImplementation(async () => {
      throw new Error("network down");
    });
    expect(() => logDatabaseError("boom", "op")).not.toThrow();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(errorSpy).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(errorSpy.mock.calls)).toContain("envelope send failed");
  });

  it("ignores a malformed DSN without sending", () => {
    vi.stubEnv("SENTRY_DSN", "not a dsn");
    logDatabaseError("boom", "op");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
