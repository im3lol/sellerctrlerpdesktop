import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { eq } from "drizzle-orm";
import { organizations } from "../../db/desktop-schema";
import { createDesktopDrizzle } from "../../lib/desktop/db";

type LocalRuntime = {
  close(): void;
};

type RuntimeModule = {
  openLocalDatabase(input: { databasePath: string; migrationsDir: string }): LocalRuntime;
};

const require = createRequire(__filename);
const runtime = require("./runtime.cjs") as RuntimeModule;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "sellerctrl-desktop-drizzle-"));
const databasePath = path.join(tempRoot, "data", "sellerctrl.db");
const migrationsDir = path.resolve(__dirname, "migrations");

async function main() {
  let local: ReturnType<typeof createDesktopDrizzle> | undefined;
  try {
    runtime.openLocalDatabase({ databasePath, migrationsDir }).close();
    local = createDesktopDrizzle(databasePath);
    const organizationId = randomUUID();

    await local.db.insert(organizations).values({
      id: organizationId,
      nameAr: "شركة Drizzle المحلية",
      nameEn: "Local Drizzle Company",
      slug: "drizzle-local",
    });

    const [organization] = await local.db
      .select()
      .from(organizations)
      .where(eq(organizations.id, organizationId));

    assert.equal(organization?.nameEn, "Local Drizzle Company");
    assert.equal(organization?.vatRate, 140_000);

    console.log("[desktop-drizzle-smoke] insert and select passed");
  } finally {
    local?.close();
    const resolvedTemp = path.resolve(tempRoot);
    const resolvedOsTemp = path.resolve(os.tmpdir());
    if (!resolvedTemp.startsWith(`${resolvedOsTemp}${path.sep}`)) {
      throw new Error(`Refusing to remove unexpected smoke directory: ${resolvedTemp}`);
    }
    fs.rmSync(resolvedTemp, { recursive: true, force: true });
  }
}

void main();
