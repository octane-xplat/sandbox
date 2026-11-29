import { xplatMacOS } from '@octane-xplat/cli/macos/vite'
import { defineConfig } from 'vite'

export default defineConfig(async ({ mode }) => {
	const config = await xplatMacOS(mode, { entry: 'main.macos.ts' })

	return {
		...config,
		build: { ...config.build, minify: false, sourcemap: true },
	}
})
