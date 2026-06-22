export function isDesktopMode(): boolean {
  return runtimeEnvironment("SELLERCTRL_DESKTOP") === "1";
}

function runtimeEnvironment(name: string): string | undefined {
  return (process.env as Record<string, string | undefined>)[name];
}

function isAbsoluteFileSystemPath(value: string): boolean {
  return value.startsWith("/") || /^[a-zA-Z]:[\\/]/.test(value) || /^\\\\[^\\]+\\[^\\]+/.test(value);
}

export function requireDesktopDataDir(): string {
  if (!isDesktopMode()) throw new Error("Desktop runtime is not enabled");
  const dataDir = runtimeEnvironment("SELLERCTRL_DESKTOP_DATA_DIR")?.trim();
  if (!dataDir || !isAbsoluteFileSystemPath(dataDir)) {
    throw new Error("SELLERCTRL_DESKTOP_DATA_DIR must be an absolute path");
  }
  return dataDir;
}

export function requireDesktopDatabasePath(): string {
  const configured = runtimeEnvironment("SELLERCTRL_DESKTOP_DB_PATH")?.trim();
  const databasePath = configured || `${requireDesktopDataDir().replace(/[\\/]+$/, "")}/data/sellerctrl.db`;
  if (!isAbsoluteFileSystemPath(databasePath)) throw new Error("Desktop database path must be absolute");
  return databasePath;
}

export function validateDesktopRuntimeEnv(): void {
  requireDesktopDataDir();
  requireDesktopDatabasePath();
  if (!runtimeEnvironment("AUTH_SECRET")?.trim()) throw new Error("AUTH_SECRET is required for the desktop runtime");
}
