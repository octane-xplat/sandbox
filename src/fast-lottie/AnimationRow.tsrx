import { useState } from 'octane'
import { HStack, Text, View } from '@octane-xplat/ui'
import { Player } from './Player.tsrx'
import { samples, type PlayerStatus } from './samples'

export const listRowHeight = 142

export const rows = Array.from({ length: 48 }, (_, index) => ({
  id: 'animation-' + (index + 1),
  number: index + 1,
  sample: samples[index % samples.length],
}))

type Row = (typeof rows)[number]

const statuses: Record<PlayerStatus, string> = {
  loading: 'Loading…',
  ready: 'Playing',
  finished: 'Finished',
  unavailable: 'Android playback',
  error: 'Could not load',
}

export function AnimationRow({ row }: { row: Row }) {
  const [status, setStatus] = useState<PlayerStatus>('loading')
  return (
    <HStack className="list-row" style={{ height: listRowHeight }} testID={`gallery.row.${row.id}`}>
      <View className="list-preview">
        <Player sample={row.sample} sceneLabel={row.id} playing loop onStatus={setStatus} />
      </View>
      <View className="list-caption">
        <Text className="list-title">{row.sample.title}</Text>
        <Text className="tour-muted">{`Animation ${row.number} · ${row.sample.format}`}</Text>
        <Text className="tour-muted" testID={`gallery.status.${row.id}`}>{statuses[status]}</Text>
      </View>
    </HStack>
  )
}
