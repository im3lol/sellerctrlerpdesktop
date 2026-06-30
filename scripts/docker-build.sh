#!/bin/bash
# Runs INSIDE Docker (node:22-slim, Linux x64) to build Next.js.
# Strategy:
#  - SWC:   native linux binary (@next/swc-linux-x64-gnu) → no WASM JIT overhead (~200 MB vs ~1 GB)
#  - oxide: WASI build (@tailwindcss/oxide-wasm32-wasi)  → no 7.5 GB arena allocation
#  - lightningcss: native linux binary
set -e

NATIVE_DIR=/tmp/native
mkdir -p "$NATIVE_DIR" && cd "$NATIVE_DIR" && npm init -y > /dev/null 2>&1

LC_VER=$(node -e  "console.log(require('/workspace/node_modules/lightningcss/package.json').version)")
TW_VER=$(node -e  "console.log(require('/workspace/node_modules/@tailwindcss/oxide-win32-x64-msvc/package.json').version)" 2>/dev/null || \
         node -e  "console.log(require('/workspace/node_modules/@tailwindcss/oxide/package.json').version)")
NEXT_VER=$(node -e "console.log(require('/workspace/node_modules/next/package.json').version)")

echo "=== [1] Installing Linux native binaries ==="
echo "  lightningcss=$LC_VER  oxide=$TW_VER  next=$NEXT_VER"

install_node() {
  local spec=$1 dir=$2 dest=$3
  echo -n "  $spec ... "
  npm install --no-audit --no-fund "$spec" > /dev/null 2>&1 || { echo "WARN: install failed"; return 0; }
  local f; f=$(find "$NATIVE_DIR/node_modules/$dir" -name "*.node" 2>/dev/null | head -1)
  if [ -n "$f" ]; then mkdir -p "$(dirname "$dest")"; cp "$f" "$dest"; echo "OK"
  else echo "WARN: no .node in $dir"; fi
}

# lightningcss native
install_node "lightningcss-linux-x64-gnu@${LC_VER}" \
  "lightningcss-linux-x64-gnu" \
  "/workspace/node_modules/lightningcss/lightningcss.linux-x64-gnu.node"

# oxide: WASI build (avoids the 8-CPU × 960 MB = 7.5 GB arena pre-allocation)
echo -n "  @tailwindcss/oxide-wasm32-wasi@${TW_VER} ... "
if npm install --no-audit --no-fund --force "@tailwindcss/oxide-wasm32-wasi@${TW_VER}" > /dev/null 2>&1; then
  WASI_CJS=$(find "$NATIVE_DIR/node_modules/@tailwindcss/oxide-wasm32-wasi" -name "*.wasi.cjs" 2>/dev/null | head -1)
  WASI_WASM=$(find "$NATIVE_DIR/node_modules/@tailwindcss/oxide-wasm32-wasi" -name "*.wasm" 2>/dev/null | head -1)
  if [ -n "$WASI_CJS" ]; then
    cp "$WASI_CJS" "/workspace/node_modules/@tailwindcss/oxide/tailwindcss-oxide.wasi.cjs"
    [ -n "$WASI_WASM" ] && cp "$WASI_WASM" "/workspace/node_modules/@tailwindcss/oxide/"
    echo "OK (WASI)"
    USE_WASI=1
  else
    echo "WARN: no .wasi.cjs found"
  fi
else
  echo "WARN: WASI install failed, falling back to native oxide"
fi

if [ -z "$USE_WASI" ]; then
  install_node "@tailwindcss/oxide-linux-x64-gnu@${TW_VER}" \
    "@tailwindcss/oxide-linux-x64-gnu" \
    "/workspace/node_modules/@tailwindcss/oxide/tailwindcss-oxide.linux-x64-gnu.node"
fi

# SWC: download native Linux binary directly from npm registry (bypasses npm platform checks)
echo -n "  @next/swc-linux-x64-gnu@${NEXT_VER} ... "
SWC_TGZ="/tmp/swc-linux.tgz"
SWC_DIR="/tmp/swc-linux"
SWC_URL="https://registry.npmjs.org/@next/swc-linux-x64-gnu/-/swc-linux-x64-gnu-${NEXT_VER}.tgz"
if curl -sf -L "$SWC_URL" -o "$SWC_TGZ" 2>/dev/null; then
  rm -rf "$SWC_DIR" && mkdir -p "$SWC_DIR"
  tar -xzf "$SWC_TGZ" -C "$SWC_DIR" --strip-components=1 2>/dev/null || true
  SWC_BIN=$(find "$SWC_DIR" -name "*.node" 2>/dev/null | head -1)
  if [ -n "$SWC_BIN" ]; then
    mkdir -p "/workspace/node_modules/@next/swc-linux-x64-gnu"
    cp -r "$SWC_DIR/." "/workspace/node_modules/@next/swc-linux-x64-gnu/"
    echo "OK (native SWC via curl)"
    USE_NATIVE_SWC=1
  else
    echo "WARN: tarball extracted but no .node binary found"
  fi
else
  echo "WARN: curl download failed for $SWC_URL"
fi

# WASM SWC fallback (only needed if native SWC is unavailable)
if [ -z "$USE_NATIVE_SWC" ]; then
  WASM_DEST="/workspace/node_modules/next/wasm/@next/swc-wasm-nodejs"
  if [ ! -d "$WASM_DEST" ]; then
    echo -n "  @next/swc-wasm-nodejs@${NEXT_VER} (WASM SWC fallback) ... "
    npm install --no-audit --no-fund "@next/swc-wasm-nodejs@${NEXT_VER}" > /dev/null 2>&1
    mkdir -p "$(dirname "$WASM_DEST")"
    cp -r "$NATIVE_DIR/node_modules/@next/swc-wasm-nodejs" "$WASM_DEST" 2>/dev/null && echo "OK" || echo "WARN"
  else
    echo "  WASM SWC: already present (fallback)"
  fi
  export NEXT_TEST_NATIVE_DIR=/tmp/no-native && mkdir -p /tmp/no-native
  export NEXT_TEST_WASM_DIR="$WASM_DEST"
fi

echo ""
echo "=== [2] Running next build ==="
echo "  SWC: $([ -n "$USE_NATIVE_SWC" ] && echo 'native linux' || echo 'WASM fallback')"
echo "  oxide: $([ -n "$USE_WASI" ] && echo 'WASI (no 7.5 GB arena)' || echo 'native linux')"
cd /workspace
export NODE_OPTIONS="--max-old-space-size=3072"
[ -n "$USE_WASI" ] && export NAPI_RS_FORCE_WASI=true

node_modules/.bin/next build --webpack

echo "=== [3] Build complete ==="
ls -la .next/standalone/ | head -8
