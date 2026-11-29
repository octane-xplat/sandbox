/** @jsxImportSource @octane-xplat/jsx */
import { Button, Text, VStack } from '@octane-xplat/ui'
import { useSignal$ } from 'octane/signals/client'

export function ButtonSmoke() @{
  const count$ = useSignal$(0)

  function activate() {
    const count = count$.get() + 1
    count$.set(count)
    console.log('[button-smoke] activations=' + count)
  }

  <VStack>
    <Text>Sample record</Text>
    <Button
      testID="sandbox.record.activate"
      label="Activate sample record"
      accessibilityLabel="Activate sample record"
      onPress={activate}
    />
    <Text testID="sandbox.record.activations">{'Activations: ' + count$.get()}</Text>
  </VStack>
}
