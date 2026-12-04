// Structured error logging for the Neon integration.
//
// Every call writes one console line. When SENTRY_DSN is set on the backend, the
// same error is also sent to Sentry as an event, using Sentry's HTTP envelope API
// (no SDK dependency). Sending is best-effort: it never throws and never delays
// the caller.
//
// Never pass request bodies, private codes, report text or connection strings to
// these functions. Only the operation name, severity, error name, error code and
// error message are written or sent, and any connection string in a message is
// redacted before it leaves the process.

export type LogSeverity = "info" | "warning" | "error" | "critical";

const sentryLevel: Record<LogSeverity, "info" | "warning" | "error" | "fatal"> = {
  info: "info",
  warning: "warning",
  error: "error",
  critical: "fatal",
};

function redact(text: string): string {
  return text.replace(/postgres(ql)?:\/\/\S+/gi, "[redacted connection string]");
}

interface SentryTarget {
  endpoint: string;
  publicKey: string;
  dsn: string;
}

// Parses https://<public key>@<host>/<project id> into the envelope endpoint.
function sentryTarget(): SentryTarget | undefined {
  const dsn = process.env["SENTRY_DSN"];
  if (!dsn) return undefined;
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/^\/+|\/+$/g, "");
    if (!url.username || !projectId) return undefined;
    return {
      endpoint: `${url.protocol}//${url.host}/api/${projectId}/envelope/`,
      publicKey: url.username,
      dsn,
    };
  } catch {
    return undefined;
  }
}

function sendToSentry(
  line: Record<string, string>,
  error: Error | string,
): void {
  const target = sentryTarget();
  if (!target) return;
  try {
    const eventId = crypto.randomUUID().replace(/-/g, "");
    const event = {
      event_id: eventId,
      timestamp: Date.now() / 1000,
      platform: "node",
      logger: "whispers-backend",
      level: sentryLevel[line["severity"] as LogSeverity] ?? "error",
      message: redact(line["message"] ?? "unknown error"),
      tags: { operation: line["operation"] ?? "unknown" },
      extra: {
        name: line["name"] ?? (error instanceof Error ? error.name : undefined),
        code: line["code"],
      },
    };
    const envelope = [
      JSON.stringify({ event_id: eventId, dsn: target.dsn, sent_at: new Date().toISOString() }),
      JSON.stringify({ type: "event" }),
      JSON.stringify(event),
    ].join("\n");
    void fetch(target.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-sentry-envelope",
        "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${target.publicKey}, sentry_client=whispers-backend/1.0`,
      },
      body: envelope,
    }).catch(() => undefined);
  } catch {
    // Error reporting must never break the request that produced the error.
  }
}

export function logDatabaseError(
  error: Error | string,
  operation: string,
  context: { severity?: LogSeverity } = {},
): void {
  const line: Record<string, string> = {
    timestamp: new Date().toISOString(),
    severity: context.severity ?? "error",
    operation,
    message: redact(error instanceof Error ? error.message : error),
  };
  if (error instanceof Error) {
    if (error.name) line["name"] = error.name;
    const code = (error as { code?: unknown }).code;
    if (typeof code === "string") line["code"] = code;
  }
  console.error(JSON.stringify(line));
  sendToSentry(line, error);
}
