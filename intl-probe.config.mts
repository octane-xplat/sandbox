import { fileURLToPath } from 'node:url'

export function intlProbeAliases() {
  // Use separate module graphs because the native vendor chunk can evaluate
  // a dynamically imported package before the first sample.
  const entry = process.env.INTL_PROBE_MODE === 'lingui'
    ? './src/intl-mode.lingui.ts'
    : './src/intl-mode.ts'

  return [{
    find: /^#intl-probe-mode$/,
    replacement: fileURLToPath(new URL(entry, import.meta.url)),
  }]
}
