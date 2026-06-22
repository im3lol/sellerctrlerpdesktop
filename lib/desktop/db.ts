import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import * as schema from "@/db/desktop-schema";
import { requireDesktopDatabasePath } from "@/lib/desktop/runtime";

export function createDesktopDrizzle(databasePath: string) {
  if (!path.isAbsolute(databasePath)) throw new Error("Desktop database path must be absolute");

  const sqlite = new DatabaseSync(databasePath);
  sqlite.exec("PRAGMA foreign_keys = ON");
  sqlite.exec("PRAGMA busy_timeout = 5000");
  sqlite.exec("PRAGMA trusted_schema = OFF");

  const db = drizzle(
    async (query, params, method) => {
      const statement = sqlite.prepare(query);
      const values = params as SQLInputValue[];

      if (method === "run") {
        const result = statement.run(...values);
        return { rows: [{ changes: result.changes, lastInsertRowid: result.lastInsertRowid }] };
      }

      statement.setReturnArrays(true);
      if (method === "get") {
        const row = statement.get(...values);
        return { rows: row as unknown as unknown[] };
      }

      return { rows: statement.all(...values) };
    },
    { schema },
  );

  return {
    db,
    sqlite,
    close: () => sqlite.close(),
  };
}

type DesktopConnection = ReturnType<typeof createDesktopDrizzle>;
const globalForDesktopDb = globalThis as unknown as { __sellerCtrlDesktopDb?: DesktopConnection };

export function getDesktopDrizzle(): DesktopConnection {
  globalForDesktopDb.__sellerCtrlDesktopDb ??= createDesktopDrizzle(requireDesktopDatabasePath());
  return globalForDesktopDb.__sellerCtrlDesktopDb;
}
