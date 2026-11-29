#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

cli=node_modules/@octane-xplat/cli/dist/macos
runtime=(node launch.mjs "$cli")
if [[ -f pinned-checkout ]]; then
  checkout=$(cat pinned-checkout)
  runtime=(bun launch.mjs "$checkout/packages/cli/src/macos" ts)
fi

mkdir -p evidence
if ! node node_modules/vite/bin/vite.js build --mode development > evidence/build.log 2>&1; then
  tail -20 evidence/build.log
  exit 1
fi
failed=0
for trial; do
  printf 'AppKit trial %s\n' "$trial"
  case "$trial" in
    baseline|async|overlap|focus|focus-state|measure|switch|radio|overflow|no-scroll|auto-height|resize|resize-switch|resize-radio|resize-measure|minimal-sync|minimal-none|minimal-deferred) ;;
    *) printf 'Unknown trial %s\n' "$trial" >&2; exit 2 ;;
  esac
  if ! OPTIONS_TRIAL="$trial" XPLAT_MACOS_DEV_SIGNING_IDENTITY=- "${runtime[@]}" > "evidence/$trial-run.log" 2>&1; then
    tail -20 "evidence/$trial-run.log"
    failed=1
    continue
  fi
  if ! rg -a '^\[options\] (PASS|FAIL)|cannot be aborted' "evidence/$trial-run.log"; then
    tail -20 "evidence/$trial-run.log"
  fi
  if ! rg -aq '^\[options\] PASS' "evidence/$trial-run.log" ||
      rg -aq 'A universal transaction cannot be aborted after its host batch committed' "evidence/$trial-run.log"; then
    failed=1
  fi
done
exit "$failed"
