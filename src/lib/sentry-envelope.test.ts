import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { redactConnectionStrings, sendSentryEvent } from "./sentry-envelope";

const DSN = "https://fakepublickey0123@o0.ingest.us.sentry.io/42";

describe("sendSentryEvent", () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    fetchMock = vi.fn(async () => new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("does nothing without a DSN", () => {
    sendSentryEvent(undefined, { level: "error", message: "x", operation: "op", logger: "whispers-worker" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends a worker event to the project endpoint with the key and redacts connection strings", () => {
    sendSentryEvent(DSN, {
      level: "error",
      message: "failed at postgresql://u:secret@host/db",
      operation: "worker_fetch",
      logger: "whispers-worker",
    });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://o0.ingest.us.sentry.io/api/42/envelope/");
    expect(String((init.headers as Record<string, string>)["X-Sentry-Auth"])).toContain("sentry_key=fakepublickey0123");
    const body = String(init.body);
    expect(body).not.toContain("secret@");
    expect(body).toContain("[redacted connection string]");
    expect(JSON.parse(body.split("\n")[2] ?? "{}").logger).toBe("whispers-worker");
  });

  it("redacts connection strings in plain text", () => {
    expect(redactConnectionStrings("see postgres://a:b@c/d now")).toBe("see [redacted connection string] now");
  });
});
