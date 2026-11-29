import { createMacOSRoot } from '@octane-xplat/macos-appkit'
import { NSApplication, NSView, NSWindow, type NSScrollView } from '@octane-xplat/platform/macos'
import type { UniversalComponent } from 'octane/universal'
import { FocusStateFixture, type FocusWrite } from './FocusState.tsrx'
import { OptionsFixture, type Trial } from './Options.tsrx'
import '@octane-xplat/ui/theme/tokens.css'

type Snapshot = { labels: string[]; pressables: string[]; buttons: string[] }
type Automation = {
	snapshot(): Snapshot
	findId(id: string): NSView | null
	ancestors(id: string): unknown
	pressAccessibilityLabel(label: string): void
}

const fixtureTrial = process.env.OPTIONS_TRIAL ?? 'async'
const minimal = fixtureTrial.startsWith('minimal-')
const write = fixtureTrial.slice('minimal-'.length) as FocusWrite
const host = globalThis as typeof globalThis & {
	__xplatMacOSDebug?: Automation
	__xplatStopHost?: () => void
}

const app = NSApplication.sharedApplication

app.setActivationPolicy(1)

const rect = { origin: { x: 0, y: 0 }, size: { width: 800, height: 620 } }
const window = NSWindow.alloc().initWithContentRectStyleMaskBackingDefer(rect, 15, 2, false)

window.releasedWhenClosed = false
window.title = 'Sandbox options transaction'
window.contentView = NSView.alloc().initWithFrame(rect)
window.center()
app.finishLaunching()
window.orderBack(null)

const root = createMacOSRoot(window.contentView)

if (minimal) {
	root.render(FocusStateFixture as unknown as UniversalComponent<{ write: FocusWrite }>, { write })
} else {
	root.render(OptionsFixture as unknown as UniversalComponent<{ trial: Trial }>, {
		trial: fixtureTrial as Trial,
	})
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
async function replay() {
	const debug = host.__xplatMacOSDebug

	if (!debug) {
		throw new Error('AppKit automation is unavailable')
	}

	const state = (step: string, expected: string, absent?: string) => {
		const snapshot = debug.snapshot()

		console.log('[options] state', JSON.stringify({ step, ...snapshot }))

		const items = [...snapshot.labels, ...snapshot.pressables, ...snapshot.buttons]

		if (!items.includes(expected) || (absent && items.includes(absent))) {
			throw new Error(`Unexpected mounted controls at ${step}`)
		}
	}

	const scrollState = (step: string) => {
		const scroll = debug.findId('options-scroll') as NSScrollView | null

		if (scroll) {
			console.log(
				'[options] scroll geometry',
				JSON.stringify({
					step,
					viewport: Number(scroll.contentView.bounds.size.height),
					document: Number(scroll.documentView?.frame.size.height),
				}),
			)
		}
	}

	const press = (label: string) => {
		console.log('[options] press', label)
		debug.pressAccessibilityLabel(label)
	}

	console.log('[options] trial', fixtureTrial, 'window visible', Boolean(window.visible))
	if (!window.visible) {
		throw new Error('Fixture window did not mount visibly')
	}

	if (minimal) {
		state('start', 'Mount focus field', 'Focus field mounted')
		press('Mount focus field')
		await wait(200)
		state('mount and focus', write === 'none' ? 'Focus field mounted' : 'Focus state updated')
		console.log('[options] PASS', fixtureTrial)
		return
	}

	state('start', 'List options', 'Options panel')
	press('List options')
	await wait(120)
	state('open', 'Options panel')

	const dialog = debug.findId('options-dialog')

	if (!dialog) {
		throw new Error('Dialog host did not mount')
	}

	if (fixtureTrial !== 'no-scroll') {
		console.log('[options] scroll ancestry', JSON.stringify(debug.ancestors('options-scroll')))
	}

	scrollState('open')
	if (fixtureTrial.endsWith('switch')) {
		state('switch mounted', 'Include archived items')
	}

	press('Show generation cost')
	await wait(80)
	state(
		'disclose',
		fixtureTrial === 'baseline' ? 'Generation cost $0.0500' : 'Loading generation cost',
	)

	if (fixtureTrial !== 'overlap') {
		await wait(550)
		state('settled cost', 'Generation cost $0.0500', 'Loading generation cost')
		scrollState('settled cost')
	}

	press('Prioritize')
	await wait(120)
	state('switch', 'Prioritize panel', 'Options panel')
	if (debug.findId('options-dialog') !== dialog) {
		throw new Error('Switching sections replaced the dialog host')
	}

	console.log('[options] dialog host retained')
	scrollState('switch')

	const focusStateMissing =
		fixtureTrial === 'focus-state' && !debug.snapshot().labels.includes('Priority filter focused')

	if (fixtureTrial.endsWith('radio')) {
		state('radio mounted', 'Distance')
	}

	if (fixtureTrial === 'overlap') {
		state('switch while pending', 'Loading generation cost')
		await wait(550)
		state('cost in second section', 'Generation cost $0.0500', 'Loading generation cost')
	}

	press('Close options')
	await wait(200)
	state('closed', 'List options', 'Prioritize panel')
	if (debug.findId('options-dialog')) {
		throw new Error('Close left the dialog host mounted')
	}

	if (focusStateMissing) {
		throw new Error('Focus callback did not update the mounted label')
	}

	console.log('[options] PASS', fixtureTrial)
}

setTimeout(() => {
	void replay()
		.catch((error: unknown) => {
			console.log('[options] FAIL', String(error))
		})
		.finally(() => host.__xplatStopHost?.())
}, 200)
