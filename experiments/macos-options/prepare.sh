#!/usr/bin/env bash
set -euo pipefail

fixture=$(cd "$(dirname "$0")" && pwd)
sandbox=$(cd "$fixture/../.." && pwd)
checkout=${1:-}
variant=published
if [[ -n "$checkout" ]]; then
  checkout=$(cd "$checkout" && pwd)
  expected=03e32306c6a33af14e839bcd19281d39c8a77b76
  if [[ $(git -C "$checkout" rev-parse HEAD) != "$expected" ]]; then
    printf 'Expected Xplat source revision %s\n' "$expected" >&2
    exit 1
  fi
  variant=pinned
fi

mkdir -p "$sandbox/.xplat"
stage=$(mktemp -d "$sandbox/.xplat/options-$variant.XXXXXX")
cp "$fixture"/{Options.tsrx,FocusState.tsrx,main.macos.ts,launch.mjs,style.css,tsconfig.json,vite.config.mts,run.sh} "$stage/"
cp "$sandbox/patches/octane@0.16.3.patch" "$stage/"
cd "$stage"

cat > package.json <<'JSON'
{
  "name": "sandbox-options-transaction",
  "type": "module",
  "private": true,
  "packageManager": "pnpm@11.24.0",
  "xplat": {
    "targets": {
      "macos": {
        "runtime": "appkit-node-api",
        "dev": {
          "viteConfig": "vite.config.mts",
          "bundleFile": "dist/package-build/main.cjs"
        }
      }
    }
  },
  "dependencies": {
    "@nativescript/macos-node-api": "0.5.0-beta.0",
    "@octane-xplat/macos-appkit": "0.20.0",
    "@octane-xplat/platform": "0.20.0",
    "@octane-xplat/ui": "0.20.0",
    "octane": "0.16.3"
  },
  "devDependencies": {
    "@octane-xplat/cli": "0.20.0",
    "@octanejs/vite-plugin": "0.5.0",
    "vite": "8.3.6"
  }
}
JSON

if [[ "$variant" == published ]]; then
  cat > pnpm-workspace.yaml <<'YAML'
nodeLinker: hoisted
patchedDependencies:
  octane@0.16.3: octane@0.16.3.patch
allowBuilds:
  '@octane-xplat/cli': true
  esbuild: true
  protobufjs: false
YAML
  pnpm install >&2
else
  modules="$checkout/apps/macos/node_modules"
  mkdir -p node_modules/@octane-xplat
  for pkg in cli css-engine jsx macos-appkit macos-build platform ui; do
    ln -s "$checkout/packages/$pkg" "node_modules/@octane-xplat/$pkg"
  done
  for pkg in @nativescript @octanejs octane vite; do
    ln -s "$modules/$pkg" "node_modules/$pkg"
  done
  printf '%s\n' "$checkout" > pinned-checkout
fi
printf '%s\n' "$stage"
