import { useEffect, useRef, useState } from 'octane'
import { Button, HStack, SafeArea, ScrollableArea, Text, View } from '@octane-xplat/ui'
import type { ScrollableAreaHandle } from '@octane-xplat/ui'

type ScrollMetrics = { scrollTop: number; clientHeight: number; scrollHeight: number }
type Layout = 'standalone' | 'nested'

const GROWTH = [
  [7, 9, 11],
  [13, 15],
  [17, 19],
]
const BATCH_LABELS = ['Start timed growth', 'Grow after scroll back', 'Grow after return']
const EDGE_TOLERANCE = 1

function readMetrics(handle: ScrollableAreaHandle | null) {
  const view = handle?.native as ScrollMetrics | undefined
  if (!view || !Number.isFinite(view.scrollTop) || !Number.isFinite(view.scrollHeight) ||
    !Number.isFinite(view.clientHeight) || view.clientHeight <= 0) return null

  return {
    offset: view.scrollTop,
    viewport: view.clientHeight,
    content: view.scrollHeight,
    end: Math.max(0, view.scrollHeight - view.clientHeight),
  }
}

function Stream(props: { layout: Layout }) @{
  const inner = useRef<ScrollableAreaHandle | null>(null)
  const outer = useRef<ScrollableAreaHandle | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const [lines, setLines] = useState(3)
  const [batch, setBatch] = useState(0)
  const [busy, setBusy] = useState(false)

  useEffect(() => () => {
    for (const timer of timers.current) clearTimeout(timer)
  }, [])

  function later(delay: number, callback: () => void) {
    timers.current.push(setTimeout(callback, delay))
  }

  function sample(event: string, count: number, follow?: boolean) {
    const metrics = readMetrics(inner.current)
    console.log('SCROLL_PROBE ' + JSON.stringify({
      layout: props.layout, event, lines: count, inner: metrics, outer: readMetrics(outer.current), follow,
    }))
    return metrics
  }

  function grow() {
    const steps = GROWTH[batch]
    if (busy || !steps) return

    setBusy(true)
    steps.forEach((count, index) => {
      later(300 + index * 1300, () => {
        const previous = sample('before-growth', index === 0 ? lines : steps[index - 1])
        const follow = previous !== null && previous.end - previous.offset <= EDGE_TOLERANCE
        setLines(count)

        later(300, () => {
          const current = sample('after-layout', count, follow)
          if (follow && current && inner.current) {
            inner.current.scrollToOffset({ block: current.end })
          }

          later(180, () => {
            sample('settled', count, follow)
            if (index === steps.length - 1) {
              timers.current = []
              setBatch(batch + 1)
              setBusy(false)
            }
          })
        })
      })
    })
  }

  function content() {
    return Array.from({ length: lines }, (_, index) => index + 1)
  }

  <View className="probe-body">
    <HStack className="probe-controls">
      <Button testID="probe.grow" label={BATCH_LABELS[batch] ?? 'Growth complete'}
        accessibilityLabel={BATCH_LABELS[batch] ?? 'Growth complete'}
        isDisabled={busy || batch === GROWTH.length} clickAction={grow} />
      <Button testID="probe.sample" label="Sample" accessibilityLabel="Sample"
        clickAction={() => { sample('manual', lines) }} />
    </HStack>
    <Text testID="probe.state">{props.layout + ' · ' + lines + ' lines · ' + (busy ? 'growing' : 'ready')}</Text>
    @if (props.layout === 'nested') {
      <ScrollableArea ref={outer} testID="probe.workspace" label="Workspace viewport" axis="block" height={380}>
        <View className="probe-before"><Text>Workspace above stream</Text></View>
        <ScrollableArea ref={inner} testID="probe.stream" label="Stream viewport" axis="block" height={96}>
          {content().map((line) => <Text key={line} className="probe-line">{'Synthetic line ' + line}</Text>)}
        </ScrollableArea>
        <View className="probe-after"><Text>Workspace below stream</Text></View>
      </ScrollableArea>
    } @else {
      <>
        <View className="probe-before"><Text>Space above stream</Text></View>
        <ScrollableArea ref={inner} testID="probe.stream" label="Stream viewport" axis="block" height={96}>
          {content().map((line) => <Text key={line} className="probe-line">{'Synthetic line ' + line}</Text>)}
        </ScrollableArea>
      </>
    }
  </View>
}

export function ScrollProbe() @{
  const [layout, setLayout] = useState<Layout>('standalone')

  <SafeArea>
    <View className="probe-body probe-screen">
      <HStack className="probe-controls">
        <Button testID="probe.standalone" label="Standalone" accessibilityLabel="Standalone" clickAction={() => setLayout('standalone')} />
        <Button testID="probe.nested" label="Nested" accessibilityLabel="Nested" clickAction={() => setLayout('nested')} />
      </HStack>
      @if (layout === 'standalone') {
        <Stream key="standalone" layout="standalone" />
      } @else {
        <Stream key="nested" layout="nested" />
      }
    </View>
  </SafeArea>
}
