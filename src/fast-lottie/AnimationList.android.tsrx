/** @jsxImportSource @octane-xplat/jsx */
import type { ScrollView } from '@nativescript/core'
import { View } from '@octane-xplat/ui'
import { useState } from 'octane'
import { AnimationRow, listRowHeight, rows } from './AnimationRow.tsrx'

const preloadRows = 1
type MasonScroll = ScrollView & { scrollTop?: number }

export function AnimationList() {
  const [range, setRange] = useState({ start: 0, end: 0 })

  function updateWindow(scroll: MasonScroll) {
    const viewport = scroll.nativeViewProtected as android.view.View | undefined
    const visibleBounds = new android.graphics.Rect()
    if (!viewport?.getGlobalVisibleRect(visibleBounds)) {
      return
    }
    const height = visibleBounds.height() / viewport.getResources().getDisplayMetrics().density
    const offset = Math.max(0, scroll.scrollTop ?? scroll.verticalOffset ?? 0)
    const start = Math.min(rows.length, Math.max(0, Math.floor(offset / listRowHeight) - preloadRows))
    const end = Math.min(rows.length, Math.ceil((offset + height) / listRowHeight) + preloadRows)
    setRange((current) => current.start === start && current.end === end ? current : { start, end })
  }

  return (
    <scrollview
      className="list-scroll"
      testID="gallery.list"
      accessibilityLabel="Animation list"
      onLoaded={(event) => updateWindow(event.object as unknown as MasonScroll)}
      onScroll={(event) => updateWindow(event.object as unknown as MasonScroll)}
      onLayoutChanged={(event) => updateWindow(event.object as unknown as MasonScroll)}
    >
      <View className="list-content" style={{ height: listRowHeight * rows.length }}>
        {rows.slice(range.start, range.end).map((row) => (
          <View key={row.id} className="list-slot" style={{ top: (row.number - 1) * listRowHeight }}>
            <AnimationRow row={row} />
          </View>
        ))}
      </View>
    </scrollview>
  )
}
