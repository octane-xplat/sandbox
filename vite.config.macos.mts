import { macos } from '@octane-xplat/cli/macos/vite'
import { defineConfig } from 'vite'

export default defineConfig(async ({ mode }) => {
  const config = await macos(mode, {
    entry: 'probes/macos/main.ts',
    outDir: 'dist/macos',
  })
  config.build!.lib = {
    entry: 'probes/macos/main.ts',
    formats: ['cjs'],
    fileName: () => 'host.cjs',
  }
  return config
})
