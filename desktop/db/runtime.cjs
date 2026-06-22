/* eslint-disable @typescript-eslint/no-require-imports -- Desktop runtime is CommonJS. */
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

function assertAbsoluteFilePath(filePath, label) {
  if (!filePath || !path.isAbsolute(filePath)) throw new Error(`${label} must be an absolute path`);
}

function configureDatabase(database) {
  database.exec("PRAGMA foreign_keys = ON");
  database.exec("PRAGMA journal_mode = WAL");
  database.exec("PRAGMA synchronous = FULL");
  database.exec("PRAGMA busy_timeout = 5000");
  database.exec("PRAGMA trusted_schema = OFF");
}

function migrationFiles(migrationsDir) {
  if (!path.isAbsolute(migrationsDir)) throw new Error("Migrations directory must be an absolute path");
  return fs
    .readdirSync(migrationsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /^\d{4}_[a-z0-9_-]+\.sql$/i.test(entry.name))
    .map((entry) => entry.name)
    .sort();
}

function applyMigrations(database, migrationsDir) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS _desktop_migrations (
      version INTEGER PRIMARY KEY NOT NULL,
      name TEXT NOT NULL UNIQUE,
      checksum TEXT NOT NULL,
      applied_at INTEGER NOT NULL
    ) STRICT
  `);

  const appliedRows = database.prepare(
    "SELECT version, name, checksum FROM _desktop_migrations ORDER BY version",
  ).all();
  const applied = new Map(appliedRows.map((row) => [Number(row.version), row]));

  for (const fileName of migrationFiles(migrationsDir)) {
    const version = Number(fileName.slice(0, 4));
    const migrationSql = fs.readFileSync(path.join(migrationsDir, fileName), "utf8");
    const checksum = crypto.createHash("sha256").update(migrationSql).digest("hex");
    const existing = applied.get(version);

    if (existing) {
      if (existing.name !== fileName || existing.checksum !== checksum) {
        throw new Error(`Applied desktop migration ${version} has changed`);
      }
      continue;
    }

    database.exec("BEGIN IMMEDIATE");
    try {
      database.exec(migrationSql);
      database
        .prepare("INSERT INTO _desktop_migrations(version, name, checksum, applied_at) VALUES (?, ?, ?, ?)")
        .run(version, fileName, checksum, Date.now());
      database.exec("COMMIT");
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
  }
}

function checkDatabase(database) {
  const row = database.prepare("PRAGMA quick_check").get();
  const result = row?.quick_check;
  if (result !== "ok") throw new Error(`SQLite quick_check failed: ${String(result)}`);
  return { quickCheck: result };
}

function createBackup(database, backupPath) {
  assertAbsoluteFilePath(backupPath, "Backup path");
  if (fs.existsSync(backupPath)) throw new Error(`Backup already exists: ${backupPath}`);
  fs.mkdirSync(path.dirname(backupPath), { recursive: true });
  database.exec("PRAGMA wal_checkpoint(FULL)");
  database.prepare("VACUUM INTO ?").run(backupPath);
  return backupPath;
}

function nextDocumentNumber(database, { organizationId, key, year, padding = 4 }) {
  if (!organizationId || !key || !Number.isInteger(year)) throw new Error("Invalid document sequence input");
  if (!Number.isInteger(padding) || padding < 1 || padding > 10) throw new Error("Invalid sequence padding");

  database.exec("BEGIN IMMEDIATE");
  try {
    const id = crypto.randomUUID();
    const row = database
      .prepare(`
        INSERT INTO document_sequences(id, organization_id, key, year, current_value, updated_at)
        VALUES (?, ?, ?, ?, 1, ?)
        ON CONFLICT(organization_id, key, year)
        DO UPDATE SET current_value = current_value + 1, updated_at = excluded.updated_at
        RETURNING current_value
      `)
      .get(id, organizationId, key, year, Date.now());
    database.exec("COMMIT");
    const value = Number(row.current_value);
    return `${key}-${year}-${String(value).padStart(padding, "0")}`;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

function openLocalDatabase({ databasePath, migrationsDir }) {
  assertAbsoluteFilePath(databasePath, "Database path");
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  const database = new DatabaseSync(databasePath);

  try {
    configureDatabase(database);
    applyMigrations(database, migrationsDir);
    const health = checkDatabase(database);
    return {
      database,
      health,
      close: () => database.close(),
      createBackup: (backupPath) => createBackup(database, backupPath),
      nextDocumentNumber: (input) => nextDocumentNumber(database, input),
    };
  } catch (error) {
    database.close();
    throw error;
  }
}

module.exports = {
  applyMigrations,
  checkDatabase,
  configureDatabase,
  createBackup,
  nextDocumentNumber,
  openLocalDatabase,
};

