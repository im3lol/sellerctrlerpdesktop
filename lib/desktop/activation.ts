import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { desktopMeta } from "@/db/desktop-schema";
import { getDesktopDrizzle } from "@/lib/desktop/db";

// ─── Keys stored in desktop_meta ─────────────────────────────────────────────
const KEY_ACTIVATED    = "activation.activated";    // "1"
const KEY_MODULES      = "activation.modules";      // JSON array
const KEY_SERVER_URL   = "activation.serverUrl";
const KEY_LICENSE_TOKEN = "activation.licenseToken";
const KEY_EXPIRES_AT   = "activation.expiresAt";    // ISO string or ""
const KEY_LAST_ONLINE  = "activation.lastOnlineAt"; // ISO string
const OFFLINE_GRACE_MS = 7 * 24 * 60 * 60 * 1000;  // 7 days

// ─── Offline fallback HMAC (no internet required) ────────────────────────────
const OFFLINE_SECRET = "SC_DESK_K7mNpXvRtWyZb_2025_SELLERCTRL_OFFLINE";

function offlineExpected(): string {
  return createHmac("sha256", OFFLINE_SECRET).update("SELLERCTRL-DESKTOP-ACTIVATE").digest("hex").slice(0, 32).toUpperCase();
}

export function validateOfflineCode(code: string): boolean {
  const normalized = code.replace(/-/g, "").replace(/\s/g, "").toUpperCase();
  const expected = offlineExpected();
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

// ─── Online validation against web ERP ───────────────────────────────────────
export type OnlineValidationResult =
  | { ok: true; modules: string[]; expiresAt: string | null; tenantName: string | null }
  | { ok: false; error: string };

export async function validateOnline(serverUrl: string, token: string): Promise<OnlineValidationResult> {
  try {
    const base = serverUrl.replace(/\/$/, "");
    const endpoint = `${base}/api/platform/desktop-license`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: token.replace(/-/g, "").trim() }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = await res.json() as { valid?: boolean; modules?: string[]; expiresAt?: string | null; tenantName?: string | null; error?: string };
    if (!data.valid) return { ok: false, error: data.error ?? "invalid" };
    return { ok: true, modules: data.modules ?? [], expiresAt: data.expiresAt ?? null, tenantName: data.tenantName ?? null };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "network_error" };
  }
}

// ─── Activation state (reads from desktop_meta) ──────────────────────────────
async function getMeta(key: string): Promise<string | null> {
  const { db } = getDesktopDrizzle();
  const [row] = await db.select({ value: desktopMeta.value }).from(desktopMeta).where(eq(desktopMeta.key, key)).limit(1);
  return row?.value ?? null;
}

async function setMeta(key: string, value: string): Promise<void> {
  const { db } = getDesktopDrizzle();
  await db.insert(desktopMeta).values({ key, value }).onConflictDoUpdate({ target: desktopMeta.key, set: { value } });
}

export async function isActivated(): Promise<boolean> {
  try {
    const flag = await getMeta(KEY_ACTIVATED);
    if (flag !== "1") return false;
    // Check expiry (online license)
    const expiresAt = await getMeta(KEY_EXPIRES_AT);
    if (expiresAt && new Date(expiresAt) < new Date()) {
      // Try a quick re-validation (fire-and-forget if it fails)
      void tryHeartbeat();
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function getActiveModules(): Promise<string[]> {
  try {
    const raw = await getMeta(KEY_MODULES);
    if (!raw) return [];
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

export async function saveOnlineActivation(serverUrl: string, token: string, modules: string[], expiresAt: string | null): Promise<void> {
  const { db } = getDesktopDrizzle();
  const entries: Array<{ key: string; value: string }> = [
    { key: KEY_ACTIVATED, value: "1" },
    { key: KEY_SERVER_URL, value: serverUrl },
    { key: KEY_LICENSE_TOKEN, value: token.replace(/-/g, "").trim() },
    { key: KEY_MODULES, value: JSON.stringify(modules) },
    { key: KEY_EXPIRES_AT, value: expiresAt ?? "" },
    { key: KEY_LAST_ONLINE, value: new Date().toISOString() },
  ];
  for (const e of entries) {
    await db.insert(desktopMeta).values(e).onConflictDoUpdate({ target: desktopMeta.key, set: { value: e.value } });
  }
  void db;
}

export async function saveOfflineActivation(modules: string[]): Promise<void> {
  const { db } = getDesktopDrizzle();
  const entries: Array<{ key: string; value: string }> = [
    { key: KEY_ACTIVATED, value: "1" },
    { key: KEY_MODULES, value: JSON.stringify(modules) },
    { key: KEY_EXPIRES_AT, value: "" },
    { key: KEY_LAST_ONLINE, value: "" },
  ];
  for (const e of entries) {
    await db.insert(desktopMeta).values(e).onConflictDoUpdate({ target: desktopMeta.key, set: { value: e.value } });
  }
  void db;
}

async function tryHeartbeat(): Promise<void> {
  const serverUrl = await getMeta(KEY_SERVER_URL);
  const token = await getMeta(KEY_LICENSE_TOKEN);
  if (!serverUrl || !token) return;

  let result: Awaited<ReturnType<typeof validateOnline>>;
  try {
    result = await validateOnline(serverUrl, token);
  } catch {
    // Pure network failure (server unreachable) — apply grace period only
    const lastOnline = await getMeta(KEY_LAST_ONLINE);
    if (!lastOnline || Date.now() - new Date(lastOnline).getTime() > OFFLINE_GRACE_MS) {
      await setMeta(KEY_ACTIVATED, "0");
    }
    return;
  }

  if (result.ok) {
    await saveOnlineActivation(serverUrl, token, result.modules, result.expiresAt);
  } else {
    // Server explicitly rejected (revoked / expired / invalid) — lock immediately, no grace
    await setMeta(KEY_ACTIVATED, "0");
  }
}

/** Call periodically from Electron main process to keep license fresh. */
export async function heartbeat(): Promise<void> {
  await tryHeartbeat();
}
