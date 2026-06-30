#!/bin/bash
# Run directly in WSL2 (no Docker needed).
# Usage from Windows:  wsl.exe -- bash /mnt/e/Dev/Ctrl\ ERP\ Desktop/scripts/wsl-build.sh
#
# taskset -c 0,1 caps oxide to 2 CPUs → 1.9 GB arena (not 7.5 GB).
set -e

PROJ="/mnt/e/Dev/Ctrl ERP Desktop"
NATIVE_DIR=/tmp/native_wsl
mkdir -p "$NATIVE_DIR" && cd "$NATIVE_DIR" && npm init -y > /dev/null 2>&1

LC_VER=$(node -e  "console.log(require('$PROJ/node_modules/lightningcss/package.json').version)")
TW_VER=$(node -e  "console.log(require('$PROJ/node_modules/@tailwindcss/oxide-win32-x64-msvc/package.json').version)" 2>/dev/null || \
         node -e  "console.log(require('$PROJ/node_modules/@tailwindcss/oxide/package.json').version)")
NEXT_VER=$(node -e "console.log(require('$PROJ/node_modules/next/package.json').version)")

echo "=== [1] Installing Linux native CSS binaries ==="

install_pkg() {
  local spec=$1 dir=$2 dest=$3
  echo -n "  $spec ... "
  npm install --no-audit --no-fund "$spec" > /dev/null 2>&1 || { echo "WARN"; return 0; }
  local f; f=$(find "$NATIVE_DIR/node_modules/$dir" -name "*.node" 2>/dev/null | head -1)
  if [ -n "$f" ]; then mkdir -p "$(dirname "$dest")"; cp "$f" "$dest"; echo "OK"
  else echo "WARN: no .node"; fi
}

install_pkg "lightningcss-linux-x64-gnu@${LC_VER}" \
  "lightningcss-linux-x64-gnu" \
  "$PROJ/node_modules/lightningcss/lightningcss.linux-x64-gnu.node"

install_pkg "@tailwindcss/oxide-linux-x64-gnu@${TW_VER}" \
  "@tailwindcss/oxide-linux-x64-gnu" \
  "$PROJ/node_modules/@tailwindcss/oxide/tailwindcss-oxide.linux-x64-gnu.node"

WASM_DEST="$PROJ/node_modules/next/wasm/@next/swc-wasm-nodejs"
if [ ! -d "$WASM_DEST" ]; then
  echo -n "  @next/swc-wasm-nodejs@${NEXT_VER} ... "
  npm install --no-audit --no-fund "@next/swc-wasm-nodejs@${NEXT_VER}" > /dev/null 2>&1
  cp -r "$NATIVE_DIR/node_modules/@next/swc-wasm-nodejs" "$WASM_DEST" 2>/dev/null && echo "OK" || echo "WARN"
else
  echo "  WASM SWC: already present"
fi

echo ""
echo "=== [2] Running next build via taskset (2 CPUs → oxide=1.9 GB) ==="
cd "$PROJ"
export NEXT_TEST_NATIVE_DIR=/tmp/no-native_wsl && mkdir -p /tmp/no-native_wsl
export NEXT_TEST_WASM_DIR="$WASM_DEST"
export NODE_OPTIONS="--max-old-space-size=2048"
export SELLERCTRL_DESKTOP=1
export SELLERCTRL_DESKTOP_DATA_DIR=/tmp/bld_wsl
export SELLERCTRL_DESKTOP_DB_PATH=/tmp/bld_wsl/build.db
export AUTH_SECRET=build-placeholder
export AUTH_URL=http://localhost:3000
export AUTH_TRUST_HOST=true
export DATABASE_URL=postgres://build:build@localhost/build
export NEXT_TELEMETRY_DISABLED=1
mkdir -p /tmp/bld_wsl

# taskset -c 0,1 → sched_getaffinity returns 2 CPUs → oxide 2×960 MB = 1.9 GB
taskset -c 0,1 node_modules/.bin/next build --webpack

echo "=== [3] Done ==="
ls -la .next/standalone/ 2>/dev/null | head -6 || echo "(check .next/standalone/)"
