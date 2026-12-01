#!/usr/bin/env bash
# Packages the project's editable source as <project>-src.tar.gz beside the
# project folder. Run from the project root.
#   bash package-source.sh
set -euo pipefail
[ -f package.json ] && [ -f svelte.config.js ] || { echo "error: run from an artifactory project root" >&2; exit 1; }
NAME="$(basename "$PWD")"
OUT="../$NAME-src.tar.gz"
tar --exclude=node_modules --exclude=dist --exclude=bundle.html --exclude=shot.png \
  --exclude='*.tsbuildinfo' --exclude=.git \
  -czf "$OUT" -C .. "$NAME"
echo "wrote $(cd .. && pwd)/$NAME-src.tar.gz"
