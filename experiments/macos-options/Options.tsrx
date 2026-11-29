/** @jsxImportSource @octane-xplat/jsx */
import { useCallback, useLayoutEffect, useRef, useState } from 'octane'
import {
	Button,
	Dialog,
	Heading,
	RadioList,
	ScrollableArea,
	Switch,
	Text,
	TextInput,
	View,
	useMeasure,
} from '@octane-xplat/ui'

import type { TextInputHandle } from '@octane-xplat/ui'
import './style.css'

export type Trial =
	| 'baseline'
	| 'async'
	| 'overlap'
	| 'focus'
	| 'focus-state'
	| 'measure'
	| 'overflow'
	| 'no-scroll'
	| 'switch'
	| 'radio'
	| 'auto-height'
	| 'resize'
	| 'resize-switch'
	| 'resize-radio'
	| 'resize-measure'

type Cost = 'hidden' | 'loading' | 'ready'

const priorities = [
	{ value: 'time', label: 'Time' },
	{ value: 'distance', label: 'Distance' },
]

const rows = Array.from({ length: 18 }, (_, index) => `Synthetic item ${index + 1}`)

export function OptionsFixture(props: { trial: Trial }) @{
	const [section, setSection] = useState<'options' | 'prioritize' | null>(null)
	const [cost, setCost] = useState<Cost>('hidden')
	const request = useRef(0)
	let viewportHeight: number | undefined = 220

	if (props.trial === 'auto-height') {
		viewportHeight = undefined
	} else if (props.trial.startsWith('resize')) {
		viewportHeight = section === 'prioritize' ? 150 : cost === 'ready' ? 260 : 180
	}

	const close = () => {
		request.current += 1
		setCost('hidden')
		setSection(null)
	}

	const disclose = () => {
		if (props.trial === 'baseline') {
			setCost('ready')
			return
		}

		const id = ++request.current

		setCost('loading')
		void new Promise<void>((resolve) => setTimeout(resolve, 500)).then(() => {
			if (request.current === id) {
				console.log('[options] async cost resolved')
				setCost('ready')
			}
		})
	}

	<View className="fixture-root">
		<Button
			id="list-options"
			testID="fixture.open"
			label="List options"
			accessibilityLabel="List options"
			clickAction={() => setSection('options')}
		/>
		@if (section !== null) {
			<Dialog
				id="options-dialog"
				isOpen
				accessibilityLabel="Options fixture"
				width={440}
				maxHeight={480}
				onOpenChange={(open) => {
					if (!open) {
						close()
					}
				}}
			>
				<Heading level={2}>
					{section === 'options' ? 'Options panel' : 'Prioritize panel'}
				</Heading>
				<Button
					testID="fixture.close"
					label="Close options"
					accessibilityLabel="Close options"
					clickAction={close}
				/>
				@if (props.trial === 'no-scroll') {
					<Section
						section={section}
						cost={cost}
						trial={props.trial}
						disclose={disclose}
						prioritize={() => setSection('prioritize')}
					/>
				} @else {
					<ScrollableArea
						id="options-scroll"
						height={viewportHeight}
						label="Panel contents"
						testID="fixture.scroll"
					>
						<Section
							section={section}
							cost={cost}
							trial={props.trial}
							disclose={disclose}
							prioritize={() => setSection('prioritize')}
						/>
					</ScrollableArea>
				}
			</Dialog>
		}
	</View>
}

function Section(props: {
	section: 'options' | 'prioritize'
	cost: Cost
	trial: Trial
	disclose: () => void
	prioritize: () => void
}) @{
	const { ref, bounds } = useMeasure()
	const attached = useRef<object | null>(null)
	const measureRef = useCallback(
		(view: object | null) => {
			// Ignore transient same-host ref rebinding. The hook cleans up on unmount.
			if (view && attached.current !== view) {
				attached.current = view
				ref(view)
			}
		},
		[ref],
	)

	const input = useRef<TextInputHandle | null>(null)
	const [focused, setFocused] = useState(false)

	useLayoutEffect(() => {
		if (props.trial.startsWith('focus') && props.section === 'prioritize') {
			console.log('[options] focus handle', Boolean(input.current))
			input.current?.focus()
		}
	}, [props.trial, props.section])

	const measure = props.trial.endsWith('measure')

	<View className="fixture-section" ref={measure ? measureRef : undefined}>
		@if (measure) {
			<Text>
				{bounds
					? `Measurement ${Math.round(bounds.width)} × ${Math.round(bounds.height)}`
					: 'Measurement pending'}
			</Text>
		}
		@if (props.section === 'options') {
			<>
				@if (props.trial.endsWith('switch')) {
					<Switch label="Include archived items" testID="fixture.include-archived" />
				}
				<Button
					testID="fixture.disclose"
					label="Show generation cost"
					accessibilityLabel="Show generation cost"
					clickAction={props.disclose}
				/>
				<Button
					testID="fixture.prioritize"
					label="Prioritize"
					accessibilityLabel="Prioritize"
					clickAction={props.prioritize}
				/>
			</>
		} @else {
			<>
				<TextInput
					testID="fixture.priority"
					id="priority"
					accessibilityLabel="Priority filter"
					placeholder="Priority filter"
					ref={input}
					onFocus={() => {
						console.log('[options] priority focused')
						if (props.trial === 'focus-state') {
							setFocused(true)
						}
					}}
				/>
				@if (props.trial.endsWith('radio')) {
					<RadioList
						accessibilityLabel="Priority order"
						defaultValue="time"
						options={priorities}
					/>
				}
				<Text>{focused ? 'Priority filter focused' : 'Priority section ready'}</Text>
			</>
		}
		@if (props.cost === 'loading') {
			<Text>Loading generation cost</Text>
		} @else if (props.cost === 'ready') {
			<>
				<Text>Generation cost $0.0500</Text>
				@if (
					props.trial === 'overflow' ||
					props.trial === 'no-scroll'
				) {
					@for (const row of rows; key row) {
						<Text className="fixture-row">{row}</Text>
					}
				}
			</>
		}
	</View>
}
