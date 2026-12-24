#!/bin/bash
set -euo pipefail

APP_NAME="expressfit"
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

VERSION="$(grep -E '"version"' manifest.json | head -1 | sed -E 's/.*"version"[[:space:]]*:[[:space:]]*"([^"]+)".*/\1/')"
OUT_ZIP="${APP_NAME}-v${VERSION}-webstore.zip"

rm -f "$OUT_ZIP"

find . -type f \
  ! -path './dist/*' \
  ! -path './.git/*' \
  ! -path './node_modules/*' \
  ! -iname 'readme*' \
  ! -name '.gitignore' \
  ! -name '.DS_Store' \
  ! -name 'package.json' \
  ! -name 'package-lock.json' \
  ! -name '.claspignore' \
  ! -name 'deploy.sh' \
  ! -name '*.map' \
  ! -name '*.sh' \
  ! -name '*.zip' \
  \( \
    -name 'manifest.json' \
    -o -name '*.html' \
    -o -name '*.js' \
    -o -name '*.css' \
    -o -name '*.png' \
    -o -name '*.jpg' \
    -o -name '*.jpeg' \
    -o -name '*.svg' \
    -o -name '*.gif' \
    -o -path './_locales/*' \
  \) \
  | LC_ALL=C sort \
  | zip -q "$OUT_ZIP" -@

echo "✓ Packed ${APP_NAME} v${VERSION}"
