import { macos } from '@octane-xplat/cli/macos/vite'
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => macos(mode, { entry: 'src/macos/main.tsrx' }))
