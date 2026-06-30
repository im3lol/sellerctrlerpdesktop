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

function run(cmd, label) {
  console.log(`\n▶ ${label}`);
  execSync(cmd, { cwd: root, stdio: "inherit", shell: true });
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
run("npm run build", "Building Next.js (standalone)");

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
run(
  `npx electron-builder --win --config electron-builder.json5`,
  "Packaging with electron-builder",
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
