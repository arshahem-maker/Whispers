/**
 * Database connection lifecycle management
 * Handles cleanup and graceful shutdown of database connections
 */

import type postgres from "postgres";

type Database = ReturnType<typeof postgres>;

let dbInstance: Database | undefined;

/**
 * Register a cleanup handler to gracefully close database connections
 * Call this once on application startup
 */
export function registerDatabaseCleanup(): void {
  // Handle SIGTERM (graceful shutdown)
  process.on("SIGTERM", async () => {
    console.log("SIGTERM received, closing database connection...");
    if (dbInstance) {
      await dbInstance.end();
      dbInstance = undefined;
      console.log("Database connection closed");
    }
    process.exit(0);
  });

  // Handle SIGINT (Ctrl+C)
  process.on("SIGINT", async () => {
    console.log("SIGINT received, closing database connection...");
    if (dbInstance) {
      await dbInstance.end();
      dbInstance = undefined;
      console.log("Database connection closed");
    }
    process.exit(0);
  });

  // Handle uncaught exceptions
  process.on("uncaughtException", async (error) => {
    console.error("Uncaught exception, cleaning up database...", error);
    if (dbInstance) {
      await dbInstance.end();
      dbInstance = undefined;
    }
    process.exit(1);
  });
}

/**
 * Set the database instance for cleanup tracking
 */
export function setDatabaseInstance(db: Database): void {
  dbInstance = db;
}

/**
 * Manually close the database connection
 */
export async function closeDatabaseConnection(): Promise<void> {
  if (dbInstance) {
    await dbInstance.end();
    dbInstance = undefined;
  }
}
