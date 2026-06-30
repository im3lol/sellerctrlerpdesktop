import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { desktopMeta } from "@/db/desktop-schema";
import { getDesktopDrizzle } from "@/lib/desktop/db";

// Embedded product secret — change this per release to invalidate old codes.
// Keep this server-side only (never import from browser bundles).
const PRODUCT_SECRET = "SC_DESK_K7mNpXvRtWyZb_2025_SELLERCTRL_OFFLINE";
const META_KEY = "activationCode";

function computeExpected(): string {
  return createHmac("sha256", PRODUCT_SECRET).update("SELLERCTRL-DESKTOP-ACTIVATE").digest("hex").slice(0, 32).toUpperCase();
}

export function validateActivationCode(code: string): boolean {
  const normalized = code.replace(/-/g, "").replace(/\s/g, "").toUpperCase();
  const expected = computeExpected();
  try {
    return normalized.length === expected.length && timingSafeEqual(Buffer.from(normalized), Buffer.from(expected));
  } catch {
    return false;
  }
}

export function formatActivationCode(raw: string): string {
  const clean = raw.replace(/-/g, "").toUpperCase();
  return clean.match(/.{1,8}/g)?.join("-") ?? clean;
}

export async function isActivated(): Promise<boolean> {
  try {
    const { db } = getDesktopDrizzle();
    const [row] = await db.select({ value: desktopMeta.value }).from(desktopMeta).where(eq(desktopMeta.key, META_KEY)).limit(1);
    if (!row) return false;
    return validateActivationCode(row.value);
  } catch {
    return false;
  }
}

export async function saveActivationCode(code: string): Promise<void> {
  const { db } = getDesktopDrizzle();
  const normalized = code.replace(/-/g, "").toUpperCase();
  await db
    .insert(desktopMeta)
    .values({ key: META_KEY, value: normalized })
    .onConflictDoUpdate({ target: desktopMeta.key, set: { value: normalized } });
}
