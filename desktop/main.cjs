/* eslint-disable @typescript-eslint/no-require-imports -- Electron entrypoint runs as CommonJS. */
const { app, BrowserWindow, Menu, nativeTheme, shell } = require("electron");
const { spawn, spawnSync } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { openLocalDatabase } = require("./db/runtime.cjs");

const isFlowTest = process.argv.includes("--next-flow-test");
const shouldStartNext = app.isPackaged || process.argv.includes("--start-next") || process.argv.includes("--next-smoke") || isFlowTest;
const isSmokeTest = process.argv.includes("--smoke-test") || process.argv.includes("--next-smoke") || isFlowTest;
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
  isFlowTest && !requestedDataDir
    ? new Error("Desktop flow test requires an explicit SELLERCTRL_DESKTOP_DATA_DIR")
    : !relativeDataPath.startsWith("..") && !path.isAbsolute(relativeDataPath)
    ? new Error("Desktop data directory must be outside the application source directory")
    : null;
let localNextUrl = null;
let localNextBaseUrl = null;
let nextProcess = null;
let isQuitting = false;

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
  if (localNextUrl) return localNextUrl;
  const configuredUrl = process.env.SELLERCTRL_DESKTOP_URL?.trim();
  if (!configuredUrl) return shellUrl;
  if (!isLoopbackUrl(configuredUrl)) {
    throw new Error("SELLERCTRL_DESKTOP_URL must use http://127.0.0.1 or http://localhost");
  }
  return configuredUrl;
}

function assertNoEnvironmentFiles() {
  const environmentFiles = fs
    .readdirSync(applicationSourceRoot, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.startsWith(".env") && entry.name !== ".env.example")
    .map((entry) => entry.name);
  if (environmentFiles.length > 0) {
    throw new Error(`Desktop mode refuses project environment files: ${environmentFiles.join(", ")}`);
  }
}

function getOrCreateAuthSecret() {
  const secretPath = path.join(dataRoot, "config", "auth-secret");
  if (fs.existsSync(secretPath)) return fs.readFileSync(secretPath, "utf8").trim();

  const secret = crypto.randomBytes(48).toString("base64url");
  const temporaryPath = `${secretPath}.${process.pid}.tmp`;
  fs.writeFileSync(temporaryPath, `${secret}\n`, { encoding: "utf8", flag: "wx", mode: 0o600 });
  fs.renameSync(temporaryPath, secretPath);
  return secret;
}

function reserveLoopbackPort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : null;
      server.close((error) => (error || !port ? reject(error || new Error("Unable to reserve port")) : resolve(port)));
    });
  });
}

function desktopServerEnvironment(port) {
  const environment = { ...process.env };
  const blockedNames = new Set([
    "DATABASE_URL",
    "DB_SSL_INSECURE",
    "CRON_SECRET",
    "ANTHROPIC_API_KEY",
    "SCRAPER_TOKEN",
  ]);
  const blockedPrefixes = ["SUPABASE_", "S3_", "GOOGLE_SERVICE_ACCOUNT_"];
  for (const name of Object.keys(environment)) {
    if (blockedNames.has(name) || blockedPrefixes.some((prefix) => name.startsWith(prefix))) delete environment[name];
  }

  return {
    ...environment,
    ELECTRON_RUN_AS_NODE: "1",
    SELLERCTRL_DESKTOP: "1",
    SELLERCTRL_DESKTOP_DATA_DIR: dataRoot,
    SELLERCTRL_DESKTOP_DB_PATH: path.join(dataRoot, "data", "sellerctrl.db"),
    AUTH_SECRET: getOrCreateAuthSecret(),
    AUTH_URL: `http://127.0.0.1:${port}`,
    AUTH_TRUST_HOST: "true",
    NEXT_TELEMETRY_DISABLED: "1",
    // Required by the Next.js standalone server (server.js reads these from process.env)
    PORT: String(port),
    HOSTNAME: "127.0.0.1",
    NODE_ENV: app.isPackaged ? "production" : (environment.NODE_ENV ?? "development"),
  };
}

async function waitForNextServer(baseUrl) {
  const healthUrl = `${baseUrl}/api/desktop/health`;
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    if (nextProcess?.exitCode !== null) {
      throw new Error(`Local Next server exited with code ${nextProcess?.exitCode}`);
    }
    try {
      const response = await fetch(healthUrl, { signal: AbortSignal.timeout(2_000) });
      if (response.ok) {
        const health = await response.json();
        if (health?.ok && health?.runtime === "desktop") return;
      }
    } catch {
      // Compilation and first startup can take a while; keep polling the private loopback endpoint.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Local Next server did not become ready within 120 seconds");
}

async function startLocalNextServer() {
  const port = await reserveLoopbackPort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const env = desktopServerEnvironment(port);

  if (app.isPackaged) {
    // Production: run the pre-built Next.js standalone server from extraResources.
    const serverDir = path.join(process.resourcesPath, "server");
    const serverScript = path.join(serverDir, "server.js");
    if (!fs.existsSync(serverScript)) throw new Error(`Packaged Next.js server not found: ${serverScript}`);

    nextProcess = spawn(process.execPath, [serverScript], {
      cwd: serverDir,
      env,
      stdio: "inherit",
      windowsHide: true,
    });
  } else {
    // Development: run next dev from source.
    assertNoEnvironmentFiles();
    const nextCli = path.join(applicationSourceRoot, "node_modules", "next", "dist", "bin", "next");
    if (!fs.existsSync(nextCli)) throw new Error("Next.js runtime is missing; run npm install in the desktop copy");

    nextProcess = spawn(
      process.execPath,
      [nextCli, "dev", applicationSourceRoot, "--hostname", "127.0.0.1", "--port", String(port)],
      {
        cwd: applicationSourceRoot,
        env,
        stdio: "inherit",
        windowsHide: true,
      },
    );
  }

  nextProcess.once("error", (error) => console.error(`[desktop-next] process error: ${error.message}`));
  await waitForNextServer(baseUrl);
  localNextUrl = `${baseUrl}/desktop`;
  localNextBaseUrl = baseUrl;
  console.log(`[desktop-next] ready on private loopback port ${port}`);
}

function stopLocalNextServer() {
  if (!nextProcess || nextProcess.exitCode !== null) return;
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/PID", String(nextProcess.pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" });
  } else {
    nextProcess.kill("SIGTERM");
  }
  nextProcess = null;
}

async function waitForRenderer(window, expression, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if (await window.webContents.executeJavaScript(`Boolean(${expression})`)) return;
    } catch {
      // A navigation can temporarily destroy the JavaScript context.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Desktop renderer condition timed out: ${expression}`);
}

function ensureLocalDataDirectories() {
  for (const name of ["data", "files", "backups", "logs", "config"]) {
    fs.mkdirSync(path.join(dataRoot, name), { recursive: true });
  }
}

function verifyLocalDatabase() {
  // In a packaged build, migrations are placed in extraResources/migrations by electron-builder.
  const migrationsDir = app.isPackaged
    ? path.join(process.resourcesPath, "migrations")
    : path.join(__dirname, "db", "migrations");

  const local = openLocalDatabase({
    databasePath: path.join(dataRoot, "data", "sellerctrl.db"),
    migrationsDir,
  });
  try {
    console.log(`[desktop-db] SQLite ready: ${local.health.quickCheck}`);
  } finally {
    local.close();
  }
}

function scheduleHeartbeat() {
  if (!localNextBaseUrl) return;
  const url = `${localNextBaseUrl}/api/desktop/heartbeat`;
  const ping = () => fetch(url, { method: "POST", signal: AbortSignal.timeout(15_000) }).catch(() => {});
  ping();
  setInterval(ping, 12 * 60 * 60 * 1_000);
}

function createMainWindow() {
  const targetUrl = rendererUrl();
  let smokeTimeout;

  // Remove the default application menu (File/Edit/View/…) — feels more native.
  Menu.setApplicationMenu(null);

  // Detect system dark/light theme for the title bar accent.
  const isDark = nativeTheme.shouldUseDarkColors;
  const titleBarBg = isDark ? "#0A2040" : "#0A2040"; // brand navy always

  const window = new BrowserWindow({
    title: appName,
    width: 1440,
    height: 920,
    minWidth: 1100,
    minHeight: 700,
    show: false,
    backgroundColor: "#0A2040",
    // Windows 11 native title bar overlay: keeps native min/max/close buttons
    // but removes the default title text so the web content extends to the top.
    titleBarStyle: "hidden",
    titleBarOverlay: {
      color: titleBarBg,
      symbolColor: "#ffffff",
      height: 40,
    },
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

  window.once("ready-to-show", () => {
    if (!isSmokeTest) window.show();
  });

  let flowStepRunning = false;
  window.webContents.on("did-finish-load", () => {
    void (async () => {
      if (!isSmokeTest || flowStepRunning) return;
      flowStepRunning = true;

    if (isFlowTest) {
      await waitForRenderer(window, 'location.pathname === "/desktop/setup" && document.getElementById("companyName")');
      await window.webContents.executeJavaScript(`(() => {
        const values = {
          companyName: "SellerCtrl Desktop Test",
          adminName: "Desktop Admin",
          username: "desktop.admin",
          email: "desktop@example.local",
          password: "DesktopTest123!",
          passwordConfirm: "DesktopTest123!"
        };
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        for (const [id, value] of Object.entries(values)) {
          const input = document.getElementById(id);
          setter.call(input, value);
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.dispatchEvent(new Event("change", { bubbles: true }));
        }
        document.querySelector("form").requestSubmit();
      })()`);

      await waitForRenderer(window, 'location.pathname === "/desktop/login" && document.getElementById("identifier")');
      await window.webContents.executeJavaScript(`(() => {
        const values = { identifier: "desktop.admin", password: "DesktopTest123!" };
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        for (const [id, value] of Object.entries(values)) {
          const input = document.getElementById(id);
          setter.call(input, value);
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.dispatchEvent(new Event("change", { bubbles: true }));
        }
        document.querySelector("form").requestSubmit();
      })()`);

      await waitForRenderer(
        window,
        'location.pathname === "/desktop" && document.body.innerText.includes("SQLite") && document.body.innerText.includes("SellerCtrl Desktop Test")',
        90_000,
      );
      console.log("[desktop-flow] setup, login, and local home passed");
    }

    window.show();
    await new Promise((resolve) => setTimeout(resolve, 500));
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
    })().catch((error) => {
      console.error(`[desktop-smoke] flow failed: ${error instanceof Error ? error.message : String(error)}`);
      clearTimeout(smokeTimeout);
      app.exit(1);
    });
  });

  if (isSmokeTest) {
    smokeTimeout = setTimeout(() => {
      console.error("[desktop-smoke] timed out before the window was ready");
      app.exit(1);
    }, isFlowTest ? 180_000 : 60_000);
  }

  void window.loadURL(targetUrl);
  return window;
}

if (hasSingleInstanceLock) {
  app.whenReady()
    .then(async () => {
      if (dataPathError) throw dataPathError;
      ensureLocalDataDirectories();
      verifyLocalDatabase();
      if (shouldStartNext) await startLocalNextServer();
      if (shouldStartNext) scheduleHeartbeat();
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

  app.on("before-quit", () => {
    if (isQuitting) return;
    isQuitting = true;
    stopLocalNextServer();
  });
}
