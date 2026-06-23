/* eslint-disable @typescript-eslint/no-require-imports -- Standalone database smoke test. */
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { openLocalDatabase } = require("./runtime.cjs");

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "sellerctrl-desktop-db-"));
const databasePath = path.join(tempRoot, "data", "sellerctrl.db");
const backupPath = path.join(tempRoot, "backups", "sellerctrl-backup.db");
const migrationsDir = path.resolve(__dirname, "migrations");

try {
  const local = openLocalDatabase({ databasePath, migrationsDir });
  const organizationId = crypto.randomUUID();
  const userId = crypto.randomUUID();

  local.database
    .prepare("INSERT INTO users(id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)")
    .run(userId, "Desktop Admin", "admin@local.test", "not-a-real-login-hash", "admin");
  local.database
    .prepare("INSERT INTO organizations(id, name_ar, name_en, slug) VALUES (?, ?, ?, ?)")
    .run(organizationId, "شركة الاختبار المحلية", "Local Test Company", "local-test");
  local.database
    .prepare("INSERT INTO organization_members(id, organization_id, user_id, role) VALUES (?, ?, ?, ?)")
    .run(crypto.randomUUID(), organizationId, userId, "admin");
  local.database
    .prepare("INSERT INTO audit_logs(id, organization_id, user_id, action, entity_type, summary) VALUES (?, ?, ?, ?, ?, ?)")
    .run(crypto.randomUUID(), organizationId, userId, "CREATE", "ORGANIZATION", "Local smoke audit");

  assert.equal(local.health.quickCheck, "ok");
  assert.equal(
    local.database.prepare("SELECT count(*) AS count FROM _desktop_migrations").get().count,
    13,
  );
  assert.equal(
    local.database.prepare("SELECT count(*) AS count FROM organization_members").get().count,
    1,
  );
  assert.equal(
    local.nextDocumentNumber({ organizationId, key: "JV", year: 2026 }),
    "JV-2026-0001",
  );
  assert.equal(
    local.nextDocumentNumber({ organizationId, key: "JV", year: 2026 }),
    "JV-2026-0002",
  );
  assert.throws(
    () => local.database.prepare("UPDATE audit_logs SET summary = ?").run("tampered"),
    /audit_logs are append-only/,
  );
  assert.throws(
    () =>
      local.database
        .prepare("INSERT INTO organization_members(id, organization_id, user_id, role) VALUES (?, ?, ?, ?)")
        .run(crypto.randomUUID(), organizationId, crypto.randomUUID(), "viewer"),
    /FOREIGN KEY constraint failed/,
  );

  local.createBackup(backupPath);
  assert.throws(() => local.createBackup(backupPath), /Backup already exists/);
  local.close();

  const reopened = openLocalDatabase({ databasePath, migrationsDir });
  assert.equal(reopened.database.prepare("SELECT count(*) AS count FROM _desktop_migrations").get().count, 13);
  reopened.close();

  const backup = new DatabaseSync(backupPath, { readOnly: true });
  assert.equal(backup.prepare("PRAGMA quick_check").get().quick_check, "ok");
  assert.equal(backup.prepare("SELECT count(*) AS count FROM organizations").get().count, 1);
  backup.close();

  console.log(`[desktop-db-smoke] SQLite migration, sequence, and backup passed: ${databasePath}`);
} finally {
  const resolvedTemp = path.resolve(tempRoot);
  const resolvedOsTemp = path.resolve(os.tmpdir());
  if (!resolvedTemp.startsWith(`${resolvedOsTemp}${path.sep}`)) {
    throw new Error(`Refusing to remove unexpected smoke directory: ${resolvedTemp}`);
  }
  try {
    fs.rmSync(resolvedTemp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  } catch (error) {
    if (error?.code !== "EPERM") throw error;
    console.warn(`[desktop-db-smoke] Windows deferred temp cleanup: ${resolvedTemp}`);
  }
}
