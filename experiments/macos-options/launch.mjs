import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { mkdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const appRoot = process.cwd()
const [cli, extension = 'js'] = process.argv.slice(2)
const cliModule = (module) => import(pathToFileURL(resolve(cli, `${module}.${extension}`)).href)
const { buildMacOSNative, discoverMacOSNative, writeNativeBootstrap } = await cliModule('native')
const { createMacOSDevBundle } = await cliModule('dev-bundle')
const { hostBundle, macOSHostArch, validateHostBundle } = await cliModule('jsc-host/runtime')
const manifest = JSON.parse(await readFile('package.json', 'utf8'))
const output = resolve('dist/launch')

await mkdir(output, { recursive: true })

const appBundle = resolve('dist/package-build/main.cjs')

await validateHostBundle(appBundle, appRoot)

const { leaves, prebuilt, fingerprint } = discoverMacOSNative(appRoot)

console.log(
	'[host] native inputs',
	JSON.stringify({
		leaves: leaves.map((leaf) => leaf.name),
		prebuilt: prebuilt.map((library) => library.name),
		fingerprint,
	}),
)

const native = await buildMacOSNative(appRoot)
const bootstrap = resolve(output, 'bootstrap.js')

await writeNativeBootstrap(native, bootstrap)

const bundle = await createMacOSDevBundle(appRoot, manifest)

try {
	const executable = resolve(hostBundle, 'NativeScript.framework/Versions/A/NativeScript')
	const executableSha = createHash('sha256')
		.update(await readFile(executable))
		.digest('hex')

	console.log('[host] NativeScript.framework sha256', executableSha)

	const child = spawn(
		bundle.executable,
		[executable, appBundle, native.metadata[macOSHostArch()], bootstrap],
		{
			env: {
				...process.env,
				NODE_ENV: 'development',
				OCTANE_MACOS_AUTOMATION: '1',
				OCTANE_MACOS_EXTERNAL_RUNLOOP: '1',
			},
			stdio: 'inherit',
		},
	)

	const timer = setTimeout(() => {
		console.error('[host] replay timed out')
		child.kill('SIGKILL')
	}, 15000)

	const stop = () => child.kill('SIGTERM')

	process.on('SIGTERM', stop)
	try {
		const [code, signal] = await once(child, 'exit')

		console.log('[host] exit', code, signal)
		process.exitCode = code ?? 1
	} finally {
		clearTimeout(timer)
		process.off('SIGTERM', stop)
	}
} finally {
	await bundle.cleanup()
}
