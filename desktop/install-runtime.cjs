/* eslint-disable @typescript-eslint/no-require-imports -- Runs before the app module system is available. */
const fs = require("node:fs");
const path = require("node:path");

const electronDir = path.dirname(require.resolve("electron/package.json"));
const binary = path.join(electronDir, "dist", process.platform === "win32" ? "electron.exe" : "electron");

if (!fs.existsSync(binary)) {
  require(path.join(electronDir, "install.js"));
}
