import postgres from "postgres";

type Database = ReturnType<typeof postgres>;
let db: Database | undefined;

// Settings were changed to max 25 and prepare true on 3 December without any
// measurement, and reverted on 4 December. Change them only with load-test
// evidence. Neon's pooler supports protocol-level prepared statements if needed.
export function neonDatabase(): Database {
  // The runtime role is used when WHISPERS_RUNTIME_DATABASE_URL is set (migration 0018).
  const connection = process.env["WHISPERS_RUNTIME_DATABASE_URL"] ?? process.env["DATABASE_URL"];
  if (!connection) throw new Error("Neon database is unavailable.");
  return (db ??= postgres(connection, { max: 3, connect_timeout: 5, prepare: false }));
}
