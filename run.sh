#!/bin/bash
set -e

echo "=== Spectrum Studio ==="

if ! command -v node &>/dev/null; then
  echo "Error: Node.js is required (>=20). Install it first."
  exit 1
fi

if ! command -v pnpm &>/dev/null; then
  echo "pnpm not found. Installing..."
  npm install -g pnpm
fi

# Approve electron and esbuild builds if needed
if grep -q "electron: false" pnpm-workspace.yaml 2>/dev/null; then
  echo "Approving electron and esbuild builds..."
  sed -i 's/electron: false/electron: true/' pnpm-workspace.yaml
  sed -i 's/esbuild: false/esbuild: true/' pnpm-workspace.yaml
fi

echo "Installing dependencies..."
pnpm install

echo "Starting development server..."
pnpm dev
