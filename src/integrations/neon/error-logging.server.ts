/**
 * Error logging and monitoring for Neon database and application errors.
 * Placeholder for Sentry integration or other error tracking service.
 *
 * TODO: Replace with real Sentry initialization:
 * import * as Sentry from "@sentry/node";
 * Sentry.init({
 *   dsn: process.env.SENTRY_DSN,
 *   environment: process.env.ENVIRONMENT || "development",
 *   tracesSampleRate: 1.0,
 * });
 */

export interface LogContext {
  userId?: string;
  reportId?: string;
  workspace?: string;
  error?: Error | string;
  severity?: "info" | "warning" | "error" | "critical";
}

export function logError(context: LogContext): void {
  const { userId, reportId, workspace, error, severity = "error" } = context;

  // For now, log to console with structured format
  // In production, this should send to Sentry or similar
  const timestamp = new Date().toISOString();
  const message = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : undefined;

  console.error({
    timestamp,
    severity,
    message,
    stack,
    userId,
    reportId,
    workspace,
  });

  // TODO: Send to error tracking service (Sentry, Datadog, etc.)
  // example:
  // Sentry.captureException(error, {
  //   tags: { userId, reportId, workspace },
  //   level: severity,
  // });
}

export function logDatabaseError(
  error: Error | string,
  operation: string,
  context?: Partial<LogContext>
): void {
  logError({
    ...context,
    error,
    severity: "error",
  });

  console.error({
    operation,
    timestamp: new Date().toISOString(),
    error: error instanceof Error ? error.message : String(error),
  });
}

/**
 * Retry logic with exponential backoff for transient database failures.
 * @param fn - Async function to retry
 * @param maxRetries - Maximum number of retries (default: 3)
 * @param baseDelayMs - Initial delay in milliseconds (default: 100)
 * @returns Result of the function call
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelayMs: number = 100
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Don't retry on the last attempt
      if (attempt === maxRetries) {
        break;
      }

      // Calculate exponential backoff delay
      const delayMs = baseDelayMs * Math.pow(2, attempt);
      const jitter = Math.random() * delayMs * 0.1; // Add 10% jitter
      const totalDelayMs = delayMs + jitter;

      logDatabaseError(lastError, `retry_attempt_${attempt + 1}`, {
        severity: "warning",
      });

      // Wait before retrying
      await new Promise((resolve) => setTimeout(resolve, totalDelayMs));
    }
  }

  logDatabaseError(lastError || new Error("Unknown error"), "max_retries_exceeded", {
    severity: "critical",
  });

  throw lastError;
}
