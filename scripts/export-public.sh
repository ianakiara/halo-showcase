#!/usr/bin/env bash
# Export ONLY the clean public Lovable app files (allowlist) to a target directory,
# excluding node_modules, dist, and all internal review/audit artifacts.
set -euo pipefail

DEST="${1:?Usage: bash scripts/export-public.sh <dest-dir>}"
SRC="$(cd "$(dirname "$0")/.." && pwd)"

mkdir -p "$DEST"
ALLOWLIST=(
  ".gitignore"
  "LOVABLE.md"
  "index.html"
  "package.json"
  "package-lock.json"
  "tsconfig.json"
  "vite.config.ts"
  "public"
  "scripts"
  "src"
)

for item in "${ALLOWLIST[@]}"; do
  if [[ -d "$SRC/$item" ]]; then
    rsync -a --exclude='.DS_Store' "$SRC/$item/" "$DEST/$item/"
  else
    cp "$SRC/$item" "$DEST/$item"
  fi
done

echo "Exported clean public Lovable app allowlist to: $DEST"
