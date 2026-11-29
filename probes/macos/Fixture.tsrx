import { Button, HStack, ScrollableArea, Text, View, VStack, type ScrollableAreaHandle } from '@octane-xplat/ui'
import { useSignal$ } from 'octane/signals/client'
import './fixture.css'

export const cases = [
  { id: 'fixed-mount', atMount: true, flex: false },
  { id: 'fixed-insert', atMount: false, flex: false },
  { id: 'flex-mount', atMount: true, flex: true },
  { id: 'flex-insert', atMount: false, flex: true },
] as const

type Case = (typeof cases)[number]
export const rows = Array.from({ length: 36 }, (_, index) => index + 1)
export const viewports = new Map<string, ScrollableAreaHandle>()
export const activations = new Map<string, number>()

function activate(id: string) {
  const count = (activations.get(id) ?? 0) + 1
  activations.set(id, count)
  console.log('[probe] action', JSON.stringify({ id, count }))
}

function ScrollCase({ fixture, inserted }: { fixture: Case; inserted: boolean }) @{
  <VStack className="probe-column" id={fixture.id + '-column'}>
    <View className="probe-header"><Text>{fixture.id}</Text></View>
    <ScrollableArea
      id={fixture.id}
      className={fixture.flex ? 'probe-flex' : undefined}
      label={fixture.id}
      width="100%"
      height={fixture.flex ? undefined : 240}
      flexGrow={fixture.flex ? 1 : 0}
      flexShrink={fixture.flex ? 1 : 0}
      ref={(viewport) => {
        if (viewport) viewports.set(fixture.id, viewport)
        else viewports.delete(fixture.id)
      }}
    >
      <View>
        @if (fixture.atMount || inserted) {
          @for (const row of rows; key row) {
            <View id={fixture.id + '-row-' + row} className="probe-row">
              @if (row === 1 || row === 36) {
                <Button
                  id={fixture.id + '-button-' + row}
                  testID={fixture.id + '.button-' + row}
                  label={fixture.id + ' row ' + row}
                  accessibilityLabel={fixture.id + ' row ' + row}
                  pressAction={async () => activate(fixture.id + '-button-' + row)}
                />
              } @else {
                <Text>{'Row ' + row}</Text>
              }
            </View>
          }
        }
      </View>
    </ScrollableArea>
  </VStack>
}

export function Fixture() @{
  const inserted$ = useSignal$(false)

  <View className="probe-root">
    <Button
      id="insert-rows"
      testID="probe.insert-rows"
      label="Insert rows"
      accessibilityLabel="Insert rows"
      pressAction={async () => {
        activate('insert-rows')
        inserted$.set(true)
      }}
    />
    <HStack>
      @for (const fixture of cases; key fixture.id) {
        <ScrollCase fixture={fixture} inserted={inserted$.get()} />
      }
    </HStack>
  </View>
}
