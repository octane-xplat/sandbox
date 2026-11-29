import { useEffect, useState } from 'octane'
import { Button, SafeArea, ScrollableArea, Text, VStack } from '@octane-xplat/ui'
import { phase, sampleMode } from '#intl-probe-mode'
import { sampleTargetRelativeTime } from './target-relative-time'

type Result = { run: number; values: Record<string, string> }

function record(run: number): Result {
  const values = { ...sampleMode(), ...sampleTargetRelativeTime() }
  console.log('INTL_PROBE ' + JSON.stringify({ phase, run, values }))
  return { run, values }
}

export function IntlProbe() @{
  const [result, setResult] = useState<Result | null>(null)

  useEffect(() => {
    setResult(record(1))
  }, [])

  <SafeArea>
    <ScrollableArea>
      <VStack>
        <Text>Three-day English interval</Text>
        <Text>{phase}</Text>
        @if (result) {
          <VStack testID="intl.result">
            <Text>{'Sample ' + result.run}</Text>
            @for (const [name, value] of Object.entries(result.values)) {
              <Text key={name}>{name + ': ' + value}</Text>
            }
            <Button
              testID="intl.run"
              accessibilityLabel="Run probe again"
              label="Run probe again"
              clickAction={() => setResult(record(result.run + 1))}
            />
          </VStack>
        }
      </VStack>
    </ScrollableArea>
  </SafeArea>
}
