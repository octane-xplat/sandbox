import { VirtualList } from '@octane-xplat/ui'
import { AnimationRow, rows } from './AnimationRow.tsrx'

export function AnimationList() {
  return <VirtualList className="list-scroll" testID="gallery.list" items={rows}
    renderItem={(row) => <AnimationRow key={row.id} row={row} />} />
}
