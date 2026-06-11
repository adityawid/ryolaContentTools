#!/bin/bash
set -e

PLATFORM="${1:-auto}"

if [ "$PLATFORM" = "auto" ]; then
  case "$(uname -s)" in
    Linux*)  PLATFORM="linux" ;;
    Darwin*) PLATFORM="mac" ;;
    MINGW*|MSYS*|CYGWIN*) PLATFORM="win" ;;
    *) echo "Unknown platform. Use: ./build.sh [linux|mac|win]"; exit 1 ;;
  esac
fi

echo "=== Spectrum Studio Build ==="
echo "Platform: $PLATFORM"
echo "Output: apps/desktop/release/"
echo ""

if ! command -v node &>/dev/null; then
  echo "Error: Node.js is required (>=20)"
  exit 1
fi

if ! command -v pnpm &>/dev/null; then
  echo "Installing pnpm..."
  npm install -g pnpm
fi

echo "Installing dependencies..."
pnpm install

echo "Building for $PLATFORM..."
pnpm --filter @spectrum/desktop build:$PLATFORM

echo ""
echo "=== Build Complete ==="
echo "Packages are in: apps/desktop/release/"
ls -la apps/desktop/release/ 2>/dev/null || echo "(check release folder)"
