/** @jsxImportSource @octane-xplat/jsx */
import { useLayoutEffect, useRef, useState } from 'octane'
import { Button, Text, TextInput, View } from '@octane-xplat/ui'
import type { TextInputHandle } from '@octane-xplat/ui'

export type FocusWrite = 'sync' | 'deferred' | 'none'

export function FocusStateFixture(props: { write: FocusWrite }) @{
	const [shown, setShown] = useState(false)
	const [focused, setFocused] = useState(false)
	const input = useRef<TextInputHandle | null>(null)

	useLayoutEffect(() => {
		if (shown) {
			input.current?.focus()
		}
	}, [shown])

	<View>
		<Button
			label="Mount focus field"
			accessibilityLabel="Mount focus field"
			testID="focus.mount"
			clickAction={() => setShown(true)}
		/>
		@if (shown) {
			<View>
				<TextInput
					accessibilityLabel="Focus field"
					testID="focus.field"
					ref={input}
					onFocus={() => {
						console.log('[options] minimal focus callback', props.write)
						if (props.write === 'sync') {
							setFocused(true)
						} else if (props.write === 'deferred') {
							setTimeout(() => setFocused(true), 0)
						}
					}}
				/>
				<Text>{focused ? 'Focus state updated' : 'Focus field mounted'}</Text>
			</View>
		}
	</View>
}
