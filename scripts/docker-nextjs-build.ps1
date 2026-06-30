# Build Next.js in Docker (Linux SWC, no OOM), then package on Windows.
# SWC on Windows 8 GB machines crashes trying to allocate 7.5 GB arena.
# Linux SWC works fine. We mount the project and run scripts/docker-build.sh
# inside a node:22-slim container, then package with electron-builder on Windows.
#
# Usage: powershell -File scripts\docker-nextjs-build.ps1 [-SkipNextBuild]

param([switch]$SkipNextBuild)

$WinRoot = Split-Path -Parent $PSScriptRoot
# Docker volume mounts use forward slashes and /c/ style on Windows
$DockerRoot = $WinRoot -replace '\\', '/' -replace '^([A-Za-z]):', '/$1'
$Standalone = "$WinRoot\.next\standalone"

function Log($m)  { Write-Host "`n$m" -ForegroundColor Cyan }
function Fail($m) { Write-Host "`n[FAIL] $m" -ForegroundColor Red; exit 1 }

if (-not $SkipNextBuild) {
    Log "[1/3] Running next build inside Docker (Linux SWC)..."

    # Pass the build script as a file (avoids Windows CRLF issues with bash -c).
    # Docker mounts the project at /workspace.
    docker run --rm `
        --cpuset-cpus="0,1" `
        -v "${DockerRoot}:/workspace" `
        -w /workspace `
        -e SELLERCTRL_DESKTOP=1 `
        -e SELLERCTRL_DESKTOP_DATA_DIR=/tmp/bld `
        -e SELLERCTRL_DESKTOP_DB_PATH=/tmp/bld/build.db `
        -e AUTH_SECRET=build-placeholder `
        -e AUTH_URL=http://localhost:3000 `
        -e AUTH_TRUST_HOST=true `
        -e DATABASE_URL=postgres://build:build@localhost/build `
        -e NEXT_TELEMETRY_DISABLED=1 `
        -e "NODE_OPTIONS=--max-old-space-size=1536" `
        node:22-slim `
        bash /workspace/scripts/docker-build.sh

    if ($LASTEXITCODE -ne 0) { Fail "Docker build failed (exit $LASTEXITCODE)" }

    if (-not (Test-Path $Standalone)) { Fail ".next/standalone was not created by Docker build" }

    Log "[2/3] Copying static assets into standalone..."

    $static = "$WinRoot\.next\static"
    if (Test-Path $static) {
        New-Item -ItemType Directory -Force "$Standalone\.next\static" | Out-Null
        Copy-Item -Recurse -Force "$static\*" "$Standalone\.next\static\"
        Write-Host "  .next/static => standalone/.next/static"
    }
    $public = "$WinRoot\public"
    if (Test-Path $public) {
        New-Item -ItemType Directory -Force "$Standalone\public" | Out-Null
        Copy-Item -Recurse -Force "$public\*" "$Standalone\public\"
        Write-Host "  public/ => standalone/public"
    }

    # The standalone/node_modules from Docker are Linux binaries.
    # All runtime deps traced by Next.js into standalone are pure-JS (no native addons).
    # Heavy native packages (pg, bcryptjs, googleapis) are in serverExternalPackages
    # and NOT included in standalone. node:sqlite is a Node.js built-in.
    # Pure-JS packages work identically on Windows and Linux.
    Write-Host "  standalone/node_modules: keeping Linux-built pure-JS packages (Windows-compatible)"
}

if (-not (Test-Path $Standalone)) { Fail ".next/standalone not found. Run without -SkipNextBuild." }

Log "[3/3] Packaging with electron-builder..."
Set-Location $WinRoot
npx electron-builder --win --config electron-builder.json5
if ($LASTEXITCODE -ne 0) { Fail "electron-builder failed" }

Log "[Done] Installer:"
Get-ChildItem "$WinRoot\dist\*.exe" -ErrorAction SilentlyContinue |
    ForEach-Object { Write-Host "  dist\$($_.Name)  ($([int]($_.Length/1MB)) MB)" }
