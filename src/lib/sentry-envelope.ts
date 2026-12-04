// Sends one error event to Sentry using the HTTP envelope API. No SDK is used, so
// nothing is added to the bundle beyond fetch. Sending is best-effort: it never
// throws and is never awaited by the caller.
//
// The DSN has the form https://<public key>@<host>/<project id>. Pass only the
// operation name and the error text. Never pass request bodies, private codes,
// report text or connection strings.

export type SentryLevel = "info" | "warning" | "error" | "fatal";

export function redactConnectionStrings(text: string): string {
  return text.replace(/postgres(ql)?:\/\/\S+/gi, "[redacted connection string]");
}

function parseDsn(dsn: string): { endpoint: string; publicKey: string } | undefined {
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/^\/+|\/+$/g, "");
    if (!url.username || !projectId) return undefined;
    return { endpoint: `${url.protocol}//${url.host}/api/${projectId}/envelope/`, publicKey: url.username };
  } catch {
    return undefined;
  }
}

export function sendSentryEvent(
  dsn: string | undefined,
  event: { level: SentryLevel; message: string; operation: string; logger: string; extra?: Record<string, string | undefined> },
): Promise<void> {
  if (!dsn) {
    console.error(JSON.stringify({ sentry: "no DSN in this environment", operation: event.operation }));
    return Promise.resolve();
  }
  const target = parseDsn(dsn);
  if (!target) {
    console.error(JSON.stringify({ sentry: "DSN could not be parsed", operation: event.operation }));
    return Promise.resolve();
  }
  try {
    const eventId = crypto.randomUUID().replace(/-/g, "");
    const payload = {
      event_id: eventId,
      timestamp: Date.now() / 1000,
      platform: "node",
      logger: event.logger,
      level: event.level,
      message: redactConnectionStrings(event.message),
      tags: { operation: event.operation },
      extra: event.extra ?? {},
    };
    const envelope = [
      JSON.stringify({ event_id: eventId, dsn, sent_at: new Date().toISOString() }),
      JSON.stringify({ type: "event" }),
      JSON.stringify(payload),
    ].join("\n");
    return fetch(target.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-sentry-envelope",
        "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${target.publicKey}, sentry_client=whispers/1.0`,
      },
      body: envelope,
    }).then(
      (response) => {
        if (!response.ok) console.error(JSON.stringify({ sentry: "envelope rejected", status: response.status }));
      },
      (error: unknown) => {
        console.error(JSON.stringify({ sentry: "envelope send failed", message: error instanceof Error ? error.message : String(error) }));
      },
    );
  } catch (error) {
    // Error reporting must never break the request that produced the error.
    console.error(JSON.stringify({ sentry: "send setup failed", message: error instanceof Error ? error.message : String(error) }));
  }
  return Promise.resolve();
}
