#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */

/**
 * Build the SellerCtrl Desktop Windows installer.
 *
 * Steps:
 *   1. next build  →  .next/standalone/  (standalone Next.js server + node_modules)
 *   2. Copy .next/static  →  .next/standalone/.next/static/
 *   3. Copy public/       →  .next/standalone/public/
 *   4. electron-builder   →  dist/SellerCtrl-Setup-*.exe
 *
 * Usage:
 *   node scripts/build-win.cjs
 *   npm run desktop:build:win
 */

const { execSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const standalone = path.join(root, ".next", "standalone");
const nextStatic = path.join(root, ".next", "static");
const publicDir = path.join(root, "public");

// Stub env vars required at Next.js build time.
// These are NEVER used at runtime — the actual values are generated/injected
// by main.cjs (AUTH_SECRET) or blocked entirely (DATABASE_URL in desktop mode).
const BUILD_ENV = (() => {
  const env = { ...process.env };
  // Never let a caller's VERCEL flag suppress standalone output.
  delete env.VERCEL;
  // Never let a caller's NEXT_PRIVATE_STANDALONE_CONFIG override ours.
  delete env.NEXT_PRIVATE_STANDALONE_CONFIG;
  return {
    ...env,
    // Prevents next-auth from throwing "AUTH_SECRET is not set" during build.
    AUTH_SECRET: process.env.AUTH_SECRET || "build-time-placeholder-not-used-at-runtime",
    AUTH_URL: "http://localhost:3000",
    AUTH_TRUST_HOST: "true",
    // Prevents pg / drizzle from failing if they try to validate the URL at import.
    DATABASE_URL: process.env.DATABASE_URL || "postgres://build:build@localhost:5432/build",
    // Marks this as a desktop build so desktop-specific code paths are taken.
    SELLERCTRL_DESKTOP: "1",
    // Provide a valid-looking path so requireDesktopDataDir() doesn't throw if
    // any page is still reached during the static generation pass.
    SELLERCTRL_DESKTOP_DATA_DIR: process.env.SELLERCTRL_DESKTOP_DATA_DIR || path.join(root, ".build-tmp"),
    SELLERCTRL_DESKTOP_DB_PATH: process.env.SELLERCTRL_DESKTOP_DB_PATH || path.join(root, ".build-tmp", "build.db"),
    NEXT_TELEMETRY_DISABLED: "1",
    NODE_ENV: "production",
    // Force WASM SWC instead of the native Windows binary.
    // The native @next/swc-win32-x64-msvc pre-allocates total_physical_ram - 512MB
    // at startup (7.5 GB on an 8 GB machine), which Windows cannot commit.
    // WASM SWC allocates memory incrementally and runs fine within 3 GB.
    //
    // NEXT_TEST_NATIVE_DIR → points to an empty dir so loadNative() fails with
    //   "Cannot find module" (not "not installed"), skipping the native download
    //   and falling through to the WASM path.
    // NEXT_TEST_WASM_DIR → pre-installed WASM package so no download is needed.
    NEXT_TEST_NATIVE_DIR: path.join(root, ".build-tmp", "no-swc"),
    NEXT_TEST_WASM_DIR: path.join(root, "node_modules", "next", "wasm", "@next", "swc-wasm-nodejs"),
    // Give WASM enough V8 heap. WASM linear memory is separate but Node needs
    // room for webpack's in-memory module graph (~1 GB for large projects).
    NODE_OPTIONS: "--max-old-space-size=3072",
    RUST_BACKTRACE: "1",
  };
})();

function run(cmd, label, env = BUILD_ENV) {
  console.log(`\n▶ ${label}`);
  execSync(cmd, { cwd: root, stdio: "inherit", shell: true, env });
}

function copyDir(src, dest) {
  if (!fs.existsSync(src)) {
    console.warn(`  skip copy (not found): ${src}`);
    return;
  }
  fs.cpSync(src, dest, { recursive: true, force: true });
  console.log(`  copied: ${path.relative(root, src)} → ${path.relative(root, dest)}`);
}

// ── Step 1: Next.js standalone build ─────────────────────────────────────────
// Use --webpack to avoid Turbopack's large single-allocation CSS processing which
// can OOM on machines with <16 GB free RAM despite the 8 GB heap bump.
const nextBin = path.join(root, "node_modules", ".bin", "next");
run(`"${nextBin}" build --webpack`, "Building Next.js (standalone, webpack)");

if (!fs.existsSync(standalone)) {
  console.error(`\n✖ Standalone output not found: ${standalone}`);
  console.error("  Make sure next.config.ts has  output: 'standalone'");
  process.exit(1);
}

// ── Step 2 & 3: Copy static assets into the standalone dir ───────────────────
console.log("\n▶ Copying static assets into standalone output");
copyDir(nextStatic, path.join(standalone, ".next", "static"));
copyDir(publicDir, path.join(standalone, "public"));

// ── Step 4: electron-builder ─────────────────────────────────────────────────
// Use process.env here (not BUILD_ENV) so electron-builder sees the real system env.
run(
  `npx electron-builder --win --config electron-builder.json5`,
  "Packaging with electron-builder",
  process.env,
);

// ── Done ──────────────────────────────────────────────────────────────────────
const distDir = path.join(root, "dist");
const installers = fs.existsSync(distDir)
  ? fs.readdirSync(distDir).filter((f) => f.endsWith(".exe"))
  : [];

console.log("\n✔ Build complete!");
if (installers.length > 0) {
  installers.forEach((f) => console.log(`  dist/${f}`));
} else {
  console.log("  Output in: dist/");
}
