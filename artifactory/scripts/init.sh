#!/usr/bin/env bash
# Creates a Svelte 5 + TypeScript + Vite + Tailwind 4 artifact project from
# assets/template and installs its dependencies.
#   bash init.sh <project-name>
set -euo pipefail

NAME="${1:?usage: init.sh <project-name>}"
case "$NAME" in
  *[!a-z0-9-]*|-*) echo "error: project name must be lowercase letters, digits and hyphens" >&2; exit 1 ;;
esac
[ -e "$NAME" ] && { echo "error: $NAME already exists" >&2; exit 1; }

command -v node >/dev/null || { echo "error: node not found" >&2; exit 1; }
node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit((a===20&&b>=19)||(a===22&&b>=12)||a>22?0:1)' \
  || { echo "error: Node ^20.19 or >=22.12 required (found $(node -v))" >&2; exit 1; }

TEMPLATE="$(cd "$(dirname "${BASH_SOURCE[0]}")/../assets/template" && pwd)"
cp -R "$TEMPLATE" "$NAME"
chmod -R u+w "$NAME"
cd "$NAME"
mv gitignore .gitignore
for f in package.json index.html; do
  sed "s/__NAME__/$NAME/g" "$f" > "$f.tmp" && mv "$f.tmp" "$f"
done

# Major versions are pinned to the combination this template was tested with.
npm install --no-audit --no-fund -D \
  svelte@^5 vite@^8 @sveltejs/vite-plugin-svelte@^7 vite-plugin-singlefile@^2 \
  tailwindcss@^4 @tailwindcss/vite@^4 typescript@^6 svelte-check@^4 @tsconfig/svelte@^5

echo "scaffolded $NAME: edit src/, then run 'npm run bundle' inside it"
