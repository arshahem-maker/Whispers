// Structured error logging for the Neon integration.
//
// Every call writes one console line. When SENTRY_DSN is set on the backend, the
// same error is also sent to Sentry (see src/lib/sentry-envelope.ts).
//
// Never pass request bodies, private codes, report text or connection strings to
// these functions. Only the operation name, severity, error name, error code and
// error message are written or sent, and any connection string in a message is
// redacted before it leaves the process.

import { redactConnectionStrings, sendSentryEvent, type SentryLevel } from "@/lib/sentry-envelope";

export type LogSeverity = "info" | "warning" | "error" | "critical";

const sentryLevel: Record<LogSeverity, SentryLevel> = {
  info: "info",
  warning: "warning",
  error: "error",
  critical: "fatal",
};

export function logDatabaseError(
  error: Error | string,
  operation: string,
  context: { severity?: LogSeverity } = {},
): void {
  const severity = context.severity ?? "error";
  const message = redactConnectionStrings(error instanceof Error ? error.message : error);
  const line: Record<string, string> = {
    timestamp: new Date().toISOString(),
    severity,
    operation,
    message,
  };
  if (error instanceof Error) {
    if (error.name) line["name"] = error.name;
    const code = (error as { code?: unknown }).code;
    if (typeof code === "string") line["code"] = code;
  }
  console.error(JSON.stringify(line));
  sendSentryEvent(process.env["SENTRY_DSN"], {
    level: sentryLevel[severity],
    message,
    operation,
    logger: "whispers-backend",
    extra: { name: line["name"], code: line["code"] },
  });
}
