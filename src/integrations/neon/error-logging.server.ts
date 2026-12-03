// Structured error logging for the Neon integration. No error tracker is installed:
// output goes to the console only (see progress.md, "Things to do later").
//
// Never pass request bodies, private codes, report text or connection strings to
// these functions. Only the operation name, severity, error name, error code and
// error message are written.

export type LogSeverity = "info" | "warning" | "error" | "critical";

export function logDatabaseError(
  error: Error | string,
  operation: string,
  context: { severity?: LogSeverity } = {},
): void {
  const line: Record<string, string> = {
    timestamp: new Date().toISOString(),
    severity: context.severity ?? "error",
    operation,
    message: error instanceof Error ? error.message : error,
  };
  if (error instanceof Error) {
    if (error.name) line["name"] = error.name;
    const code = (error as { code?: unknown }).code;
    if (typeof code === "string") line["code"] = code;
  }
  console.error(JSON.stringify(line));
}
