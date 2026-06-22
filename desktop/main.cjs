/* eslint-disable @typescript-eslint/no-require-imports -- Electron entrypoint runs as CommonJS. */
const { app, BrowserWindow, Menu, shell } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { openLocalDatabase } = require("./db/runtime.cjs");

const isSmokeTest = process.argv.includes("--smoke-test");
const appName = app.isPackaged ? "SellerCtrl" : "SellerCtrl Desktop Lab";
const shellFile = path.join(__dirname, "shell.html");
const shellUrl = pathToFileURL(shellFile).toString();

app.setName(appName);

const requestedDataDir = process.env.SELLERCTRL_DESKTOP_DATA_DIR?.trim();
const platformDataRoot =
  process.platform === "win32" && process.env.LOCALAPPDATA
    ? process.env.LOCALAPPDATA
    : app.getPath("appData");
const dataRoot = path.resolve(requestedDataDir || path.join(platformDataRoot, appName));
const applicationSourceRoot = path.resolve(__dirname, "..");
const relativeDataPath = path.relative(applicationSourceRoot, dataRoot);
const dataPathError =
  !relativeDataPath.startsWith("..") && !path.isAbsolute(relativeDataPath)
    ? new Error("Desktop data directory must be outside the application source directory")
    : null;

if (!dataPathError) app.setPath("userData", dataRoot);

const hasSingleInstanceLock = app.requestSingleInstanceLock();
if (!hasSingleInstanceLock) {
  app.quit();
}

function isLoopbackUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    return url.protocol === "http:" && (url.hostname === "127.0.0.1" || url.hostname === "localhost");
  } catch {
    return false;
  }
}

function isAllowedNavigation(rawUrl) {
  return rawUrl === shellUrl || isLoopbackUrl(rawUrl);
}

function rendererUrl() {
  const configuredUrl = process.env.SELLERCTRL_DESKTOP_URL?.trim();
  if (!configuredUrl) return shellUrl;
  if (!isLoopbackUrl(configuredUrl)) {
    throw new Error("SELLERCTRL_DESKTOP_URL must use http://127.0.0.1 or http://localhost");
  }
  return configuredUrl;
}

function ensureLocalDataDirectories() {
  for (const name of ["data", "files", "backups", "logs", "config"]) {
    fs.mkdirSync(path.join(dataRoot, name), { recursive: true });
  }
}

function verifyLocalDatabase() {
  const local = openLocalDatabase({
    databasePath: path.join(dataRoot, "data", "sellerctrl.db"),
    migrationsDir: path.join(__dirname, "db", "migrations"),
  });
  try {
    console.log(`[desktop-db] SQLite ready: ${local.health.quickCheck}`);
  } finally {
    local.close();
  }
}

function createMainWindow() {
  const targetUrl = rendererUrl();
  let smokeTimeout;
  const window = new BrowserWindow({
    title: appName,
    width: 1440,
    height: 920,
    minWidth: 1100,
    minHeight: 700,
    show: false,
    backgroundColor: "#FFFFFF",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  });

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) void shell.openExternal(url);
    return { action: "deny" };
  });

  window.webContents.on("will-navigate", (event, url) => {
    if (!isAllowedNavigation(url)) event.preventDefault();
  });

  window.webContents.on("render-process-gone", (_event, details) => {
    console.error(`[desktop] renderer stopped: ${details.reason}`);
  });

  window.once("ready-to-show", async () => {
    window.show();
    if (!isSmokeTest) return;
    const capturePath = process.env.SELLERCTRL_DESKTOP_CAPTURE?.trim();
    if (capturePath) {
      const image = await window.webContents.capturePage();
      const resolvedCapturePath = path.resolve(capturePath);
      fs.mkdirSync(path.dirname(resolvedCapturePath), { recursive: true });
      fs.writeFileSync(resolvedCapturePath, image.toPNG());
      console.log(`[desktop-smoke] screenshot saved: ${resolvedCapturePath}`);
    }
    console.log("[desktop-smoke] window loaded safely");
    clearTimeout(smokeTimeout);
    setTimeout(() => app.quit(), 250);
  });

  if (isSmokeTest) {
    smokeTimeout = setTimeout(() => {
      console.error("[desktop-smoke] timed out before the window was ready");
      app.exit(1);
    }, 15_000);
  }

  void window.loadURL(targetUrl);
  return window;
}

if (hasSingleInstanceLock) {
  app.whenReady()
    .then(() => {
      if (dataPathError) throw dataPathError;
      ensureLocalDataDirectories();
      verifyLocalDatabase();
      Menu.setApplicationMenu(null);
      createMainWindow();

      app.on("activate", () => {
        if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
      });
    })
    .catch((error) => {
      console.error(`[desktop] startup failed: ${error instanceof Error ? error.message : String(error)}`);
      app.exit(1);
    });

  app.on("second-instance", () => {
    const [window] = BrowserWindow.getAllWindows();
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
